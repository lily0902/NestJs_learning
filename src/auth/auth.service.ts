import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { AuthDto, ForgotPwdDto, SigninDto, ResetPwdDto } from './dto';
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

  async signup(dto: AuthDto) {
    try {
      // generate the password hash
      const hash = await argon.hash(dto.password);
      //save the new user in the db
      const user = this.userRepository.create({
        email: dto.email,
        hash,
        name: dto.name,
      });

      //保存用戶到數據庫
      await this.userRepository.save(user);
      //返回給客戶端（不包含 hash）
      return {
        msg: 'success',
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          createAt: user.createAt,
          updatedAt: user.updatedAt,
        },
      };
    } catch (error) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      if (error.code === '23505') {
        throw new ConflictException('Email already exists');
      }
      throw error;
    }
  }

  async signin(dto: SigninDto) {
    //find the user by email
    const user = await this.userRepository.findOne({
      where: { email: dto.email },
    });

    //if user does not exist throw exception
    if (!user) {
      throw new UnauthorizedException('user does not exist');
    }

    //compare password
    const pwMatches = await argon.verify(user.hash, dto.password);

    //if password incorrect throw exception
    if (!pwMatches) {
      throw new UnauthorizedException('wrong password');
    }

    //send back the user
    return this.signToken(user.id, user.email);
  }
  async signToken(
    userId: number,
    email: string,
  ): Promise<{ access_token: string }> {
    const payload = {
      sub: userId,
      email,
    };

    const secret = this.config.get<string>('JWT_SECRET');

    const token = await this.jwt.signAsync(payload, {
      //async 函式一定會回傳 Promise
      expiresIn: '7d', // 7天 - 長期登入狀態
      secret: secret,
    });

    return {
      access_token: token,
    };
  }
  async signout(req: Request) {
    // 從 Authorization header 中提取 token
    const token = this.extractTokenFromHeader(req);
    if (!token) {
      throw new UnauthorizedException('No token provided');
    }

    // 解析 token 獲取過期時間
    const decoded: object = this.jwt.decode(token);
    if (!decoded || typeof decoded !== 'object' || !('exp' in decoded)) {
      throw new UnauthorizedException('Invalid token format');
    }

    const expiresIn =
      (decoded as { exp: number }).exp - Math.floor(Date.now() / 1000);
    if (expiresIn <= 0) {
      throw new UnauthorizedException('Token already expired');
    }

    // 將 token 加入黑名單
    await this.redisService.addToBlacklist(token, expiresIn);

    return {
      message: 'Signout successful',
      timestamp: new Date().toISOString(),
    };
  }

  async forgotPwd(dto: ForgotPwdDto) {
    try {
      // 查找用戶是否存在
      const user = await this.userRepository.findOne({
        where: { email: dto.email },
      });

      // 為了安全起見，即使用戶不存在也返回成功消息
      // 這樣可以防止惡意用戶通過 API 枚舉已存在的用戶
      if (!user) {
        return {
          message: 'If the email exists, a password reset link has been sent.',
          timestamp: new Date().toISOString(),
        };
      }

      // 生成重置 token
      const resetToken = await this.generateResetToken(user.id, user.email);

      // 將重置 token 存儲到 Redis，設置 15 分鐘過期
      const expiresIn = 15 * 60; // 15 分鐘
      await this.redisService.setResetToken(dto.email, resetToken, expiresIn);

      // 這裡應該發送郵件，但為了演示，我們返回 token
      // 在生產環境中，你應該使用郵件服務發送重置鏈接
      return {
        message: 'Password reset token generated successfully',
        resetToken, // 僅在開發環境中返回，生產環境應該通過郵件發送
        expiresIn: `${expiresIn} seconds`,
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new BadRequestException('Failed to process password reset request');
    }
  }

  async resetPwd(dto: ResetPwdDto) {
    try {
      // 驗證重置 token
      const isValidToken = await this.redisService.validateResetToken(
        dto.email,
        dto.resetToken,
      );

      if (!isValidToken) {
        throw new UnauthorizedException('Invalid or expired reset token');
      }

      // 查找用戶
      const user = await this.userRepository.findOne({
        where: { email: dto.email },
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      // 生成新密碼的 hash
      const newHash = await argon.hash(dto.newPassword);

      // 更新用戶密碼
      await this.userRepository.update(user.id, { hash: newHash });

      // 刪除使用過的重置 token
      await this.redisService.deleteResetToken(dto.email);

      // 可選：將用戶的所有 token 加入黑名單，強制重新登入
      // 這會讓用戶的所有現有會話失效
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

  private async generateResetToken(
    userId: number,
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

  private async invalidateAllUserTokens(userId: number): Promise<void> {
    // 這裡可以實現一個更複雜的邏輯來追蹤和失效用戶的所有 token
    // 簡單的做法是在 Redis 中存儲一個用戶 ID 的黑名單時間戳
    // 然後在 JWT 驗證時檢查這個時間戳
    const userTokenInvalidationKey = `user_token_invalidation:${userId}`;
    const invalidationTimestamp = Math.floor(Date.now() / 1000);

    // 設定過期時間為 JWT 過期時間 + 1天緩衝
    // 避免永久累積，同時確保安全性
    const jwtExpirationTime = 7 * 24 * 60 * 60; // 7 天
    const bufferTime = 24 * 60 * 60; // 1 天緩衝
    const totalExpirationTime = jwtExpirationTime + bufferTime;

    await this.redisService.setValue(
      userTokenInvalidationKey,
      invalidationTimestamp.toString(),
      totalExpirationTime, // 8 天後自動過期
    );
  }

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
