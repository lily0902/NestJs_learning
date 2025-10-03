import { Module } from '@nestjs/common';
import { AuthControllers } from './auth.controllers';
import { AuthService } from './auth.service';
import { AuthGuard } from './guards/auth.guard';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'src/user/entities/user.entity';
import { ConfigModule } from '@nestjs/config';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [TypeOrmModule.forFeature([User]), ConfigModule, RedisModule],
  controllers: [AuthControllers],
  providers: [AuthService, AuthGuard],
})
export class AuthModule {}
