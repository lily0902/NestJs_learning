import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorator/public.decorator';
import { RedisService } from '../../redis/redis.service';

// 1. check if the route is public (has @Public() decorator)
// 2. if not public, check for the JWT in the Authorization header
// 3. verify the JWT
// 4. check if the token is blacklisted (i.e., user has logged out)
// 5. if everything is fine, attach the user info to the request object

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private config: ConfigService,
    private reflector: Reflector,
    private redisService: RedisService,
  ) {}

  // Implement method ,check if the request is authorized
  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 如果有 @Public()，直接放行
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    // get request object
    const request = context.switchToHttp().getRequest<Request>();
    // get the token from the Authorization header
    const token = this.extractTokenFromHeader(request);
    if (!token) {
      throw new UnauthorizedException();
    }
    try {
      //get JWT secret from config
      const secret = this.config.get<string>('JWT_SECRET');
      if (!secret) {
        throw new UnauthorizedException('JWT_SECRET not configured');
      }

      // verify the token
      // decode the token and attach the payload to the request object
      //{
      //   "sub": 123,          // 用戶 ID
      //   "email": "user@example.com",
      //   "iat": 1635000000,   // token 發行時間
      //   "exp": 1635086400    // token 過期時間
      // }
      // so that we can access it in our route handlers
      // verifyAsync will throw if the token is invalid
      const payload: object = await this.jwtService.verifyAsync(token, {
        secret: secret,
      });

      //console.log('payload: ', payload);

      // check if the token is blacklisted
      const isBlacklisted = await this.redisService.isBlacklisted(token);
      if (isBlacklisted) {
        throw new UnauthorizedException('Token has been revoked');
      }
      // 💡 We're assigning the payload to the request object here
      // so that we can access it in our route handlers
      request['user'] = payload;
    } catch {
      throw new UnauthorizedException();
    }
    return true;
  }

  // split the "Bearer <token>" string and return the token part
  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
