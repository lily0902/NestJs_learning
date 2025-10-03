import {
  Controller,
  Post,
  Body,
  HttpStatus,
  HttpCode,
  Req,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { AuthDto, ForgotPwdDto, SigninDto, ResetPwdDto } from './dto';
import { Public } from './decorator/public.decorator';
import type { Request } from 'express';

@ApiTags('認證')
@Controller('auth')
export class AuthControllers {
  private readonly logger = new Logger(AuthControllers.name);

  constructor(private authService: AuthService) {}

  @Public()
  @Post('signup')
  @ApiOperation({ summary: '用戶註冊', description: '創建新用戶帳戶' })
  @ApiBody({ type: AuthDto })
  @ApiResponse({
    status: 201,
    description: '註冊成功',
    schema: {
      type: 'object',
      properties: {
        msg: { type: 'string', example: 'success' },
        user: {
          type: 'object',
          properties: {
            id: { type: 'number', example: 1 },
            email: { type: 'string', example: 'mmm@gmail.com' },
            name: { type: 'string', example: 'Test User' },
            createAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: '註冊失敗' })
  @ApiResponse({ status: 409, description: '郵箱已存在' })
  async signup(@Body() dto: AuthDto) {
    this.logger.log(`User signup attempt: ${dto.email}`);
    try {
      const result = await this.authService.signup(dto);
      this.logger.log(`User signup successful: ${dto.email}`);
      return result;
    } catch (error) {
      this.logger.error(`User signup failed: ${dto.email}`, error);
      throw error;
    }
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('signin')
  @ApiOperation({ summary: '用戶登入', description: '使用郵箱和密碼登入，成功後返回 JWT Token' })
  @ApiBody({ type: SigninDto })
  @ApiResponse({
    status: 200,
    description: '登入成功',
    schema: {
      type: 'object',
      properties: {
        access_token: {
          type: 'string',
          example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          description: 'JWT Token，有效期7天',
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: '登入失敗' })
  async signin(@Body() dto: SigninDto) {
    this.logger.log(`User signin attempt: ${dto.email}`);
    try {
      const result = await this.authService.signin(dto);
      this.logger.log(`User signin successful: ${dto.email}`);
      return result;
    } catch (error) {
      this.logger.error(`User signin failed: ${dto.email}`, error);
      throw error;
    }
  }

  @HttpCode(HttpStatus.OK)
  @Post('signout')
  async signout(@Req() req: Request) {
    this.logger.log('User signout attempt');
    try {
      const result = await this.authService.signout(req);
      this.logger.log('User signout successful');
      return result;
    } catch (error) {
      this.logger.error('User signout failed', error);
      throw error;
    }
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('forgot-password')
  async forgotPwd(@Body() dto: ForgotPwdDto) {
    this.logger.log(`Password reset request for: ${dto.email}`);
    try {
      const result = await this.authService.forgotPwd(dto);
      this.logger.log(`Password reset request processed for: ${dto.email}`);
      return result;
    } catch (error) {
      this.logger.error(
        `Password reset request failed for: ${dto.email}`,
        error,
      );
      throw error;
    }
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  async resetPwd(@Body() dto: ResetPwdDto) {
    this.logger.log(`Password reset attempt for: ${dto.email}`);
    try {
      const result = await this.authService.resetPwd(dto);
      this.logger.log(`Password reset successful for: ${dto.email}`);
      return result;
    } catch (error) {
      this.logger.error(`Password reset failed`, error);
      throw error;
    }
  }
}
