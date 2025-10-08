import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import {
  AuthDto,
  ForgotPwdDto,
  SigninDto,
  ResetPwdDto,
  SignupSuccessDto,
} from './dto';
import { RedisService } from '../redis/redis.service';
import * as argon from 'argon2';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../user/entities/user.entity';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwt: JwtService,
    private config: ConfigService,
    private redisService: RedisService,
  ) {}

  // POST /auth/signup
  // POST /auth/signin
  // POST /auth/signout
  // POST /auth/forgot-password
  // POST /auth/reset-password

  // POST /auth/signup
  // get info from dto
  // hash the password
  // save the new user in the db
  // return the saved user (without password hash)
  async signup(dto: AuthDto): Promise<SignupSuccessDto> {
    try {
      const hash = await argon.hash(dto.password);

      const user = this.userRepository.create({
        email: dto.email,
        hash,
        name: dto.name,
      });

      await this.userRepository.save(user);

      const { hash: _, ...result } = user; // eslint-disable-line @typescript-eslint/no-unused-vars
      return result;
    } catch (error) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      if (error.code === '23505') {
        throw new ConflictException('Email already exists');
      }
      throw error;
    }
  }

  // POST /auth/signin
  // find the user by email
  // - if user does not exist throw exception
  // compare password
  // - if password incorrect throw exception
  // sign id and email into jwt
  // send back the user
  async signin(dto: SigninDto) {
    const user = await this.userRepository.findOne({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException('user does not exist');
    }

    const pwMatches = await argon.verify(user.hash, dto.password);

    if (!pwMatches) {
      throw new UnauthorizedException('wrong password');
    }

    return this.signToken(user.id, user.email);
  }
  // sign token
  // get user id and email
  // get secret from env
  // generate the token with payload, secret and options
  // return the token
  async signToken(
    userId: string,
    email: string,
  ): Promise<{ access_token: string }> {
    const payload = {
      sub: userId,
      email,
    };

    const secret = this.config.get<string>('JWT_SECRET');

    const token = await this.jwt.signAsync(payload, {
      expiresIn: '7d', // 7 days
      secret: secret,
    });

    return {
      access_token: token,
    };
  }

  // POST /auth/signout
  // extract token from Authorization header
  // - if no token, throw exception
  // decode the token to get expiration time
  // - if invalid token format, throw exception
  // calculate remaining time to expire
  // - if already expired, throw exception
  // add the token to Redis blacklist with expiration time
  // return success message with timestamp
  async signout(req: Request) {
    const token = this.extractTokenFromHeader(req);
    if (!token) {
      throw new UnauthorizedException('No token provided');
    }

    const decoded: object = this.jwt.decode(token);
    if (!decoded || typeof decoded !== 'object' || !('exp' in decoded)) {
      throw new UnauthorizedException('Invalid token format');
    }

    const expiresIn =
      (decoded as { exp: number }).exp - Math.floor(Date.now() / 1000);
    if (expiresIn <= 0) {
      throw new UnauthorizedException('Token already expired');
    }

    await this.redisService.addToBlacklist(token, expiresIn);

    return {
      message: 'Signout successful',
      timestamp: new Date().toISOString(),
    };
  }

  // POST /auth/forgot-password
  // get email from dto
  // find user by email
  // - if user does not exist, return success message (to prevent email enumeration)
  // generate a reset token (JWT with short expiry and specific purpose)
  // store the reset token in Redis with expiration time
  // send the reset token via email (here we just return it for demo purposes)
  // return success message with timestamp
  async forgotPwd(dto: ForgotPwdDto) {
    try {
      const user = await this.userRepository.findOne({
        where: { email: dto.email },
      });

      if (!user) {
        return {
          message: 'If the email exists, a password reset link has been sent.',
          timestamp: new Date().toISOString(),
        };
      }

      const resetToken = await this.generateResetToken(user.id, user.email);

      const expiresIn = 15 * 60;
      await this.redisService.setResetToken(dto.email, resetToken, expiresIn);

      return {
        message: 'Password reset token generated successfully',
        resetToken,
        expiresIn: `${expiresIn} seconds`,
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new BadRequestException('Failed to process password reset request');
    }
  }

  // POST /auth/reset-password
  // validate the reset token from Redis
  // - ifa invalid or expired, throw exception
  // get email and new password from dto
  // find user by email
  // - if user does not exist, throw exception
  // hash the new password
  // update user's password in the database
  // delete the used reset token from Redis
  // optionally invalidate all existing tokens for the user (force re-login)
  // return success message with timestamp
  async resetPwd(dto: ResetPwdDto) {
    try {
      const isValidToken = await this.redisService.validateResetToken(
        dto.email,
        dto.resetToken,
      );

      if (!isValidToken) {
        throw new UnauthorizedException('Invalid or expired reset token');
      }

      const user = await this.userRepository.findOne({
        where: { email: dto.email },
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      const newHash = await argon.hash(dto.newPassword);

      await this.userRepository.update(user.id, { hash: newHash });

      await this.redisService.deleteResetToken(dto.email);

      await this.invalidateAllUserTokens(user.id);

      return {
        message: 'Password reset successfully',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new BadRequestException('Failed to reset password');
    }
  }

  //get user id, email
  //create payload with sub, email, type, iat
  //get secret from env
  //sign the payload with secret, expiry 15 minutes
  //return the token
  private async generateResetToken(
    userId: string,
    email: string,
  ): Promise<string> {
    const payload = {
      sub: userId,
      email,
      type: 'password_reset',
      iat: Math.floor(Date.now() / 1000),
    };

    const secret = this.config.get<string>('JWT_SECRET');

    return await this.jwt.signAsync(payload, {
      expiresIn: '15m',
      secret: secret,
    });
  }

  // Invalidate all existing tokens for a user by setting a timestamp in Redis
  // ensures old tokens are invalidated without permanent storage

  // get userId
  // create a Redis key for user token invalidation by userId
  // set the current timestamp as the value
  // set expiration time to JWT expiry + buffer (7 days + 1 day)
  // store in Redis
  private async invalidateAllUserTokens(userId: string): Promise<void> {
    const userTokenInvalidationKey = `user_token_invalidation:${userId}`;
    const invalidationTimestamp = Math.floor(Date.now() / 1000);

    const jwtExpirationTime = 7 * 24 * 60 * 60;
    const bufferTime = 24 * 60 * 60;
    const totalExpirationTime = jwtExpirationTime + bufferTime;

    await this.redisService.setValue(
      userTokenInvalidationKey,
      invalidationTimestamp.toString(),
      totalExpirationTime,
    );
  }

  // get token from Authorization header
  // if no token, return undefined
  // split the header to get the token part
  // if not Bearer type or no token, return undefined
  // return the token
  private extractTokenFromHeader(request: Request): string | undefined {
    const authHeader = request.headers.authorization;
    if (!authHeader) {
      return undefined;
    }

    const [type, token] = authHeader.split(' ');
    if (type !== 'Bearer' || !token) {
      return undefined;
    }

    return token;
  }
}
