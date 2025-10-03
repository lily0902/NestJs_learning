import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../src/auth/auth.module';
import { UserModule } from '../src/user/user.module';
import { User } from '../src/user/entities/user.entity';
import { Bookmark } from '../src/bookmark/entities/bookmark.entity';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from '../src/auth/guards/auth.guard';
import { RedisService } from '../src/redis/redis.service';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    AuthModule,
    UserModule,
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5433, // 強制使用測試資料庫端口
      username: 'postgres',
      password: 'postgres',
      database: 'postgres',
      entities: [User, Bookmark],
      synchronize: false, // 使用 migration 控管
    }),
    TypeOrmModule.forFeature([User, Bookmark]),
    JwtModule.register({ global: true }),
  ],
  providers: [
    {
      provide: RedisService,
      useValue: {
        addToBlacklist: jest.fn().mockResolvedValue(undefined),
        isBlacklisted: jest.fn().mockImplementation((token: string) => {
          // 在測試中，我們模擬 signout 後 token 被黑名單
          // 這裡我們檢查 token 是否包含特定的模式來決定是否黑名單
          return Promise.resolve(token.includes('blacklisted') || false);
        }),
      },
    },
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
  ],
})
export class TestAppModule {}
