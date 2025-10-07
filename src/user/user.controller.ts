import { Controller, Delete, Get, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from 'src/auth/guards/auth.guard';
import { GetUser } from 'src/auth/decorator/get-user.decorator';
import { UserService } from './user.service';
import * as interfaces from 'src/auth/interfaces';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SignupSuccessDto } from 'src/auth/dto';

@UseGuards(AuthGuard)
@ApiTags('User')
@ApiBearerAuth('access-token')
@Controller('user')
export class UserControllers {
  constructor(private userService: UserService) {}

  @Get('me')
  @ApiResponse({
    status: 200,
    schema: {
      type: 'object',
      properties: {
        id: { type: 'number', example: 1 },
        email: { type: 'string', example: 'mmm@gmail.com' },
        name: { type: 'string', example: 'Test User' },
        createAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMe(
    @GetUser() jwtPayload: interfaces.JwtPayload,
  ): Promise<SignupSuccessDto> {
    return this.userService.getMe(jwtPayload);
  }

  @Get('')
  @ApiResponse({
    status: 200,
    schema: {
      type: 'array',
      items: {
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
  })
  async getAll(): Promise<SignupSuccessDto[]> {
    return this.userService.getAll();
  }

  @Get(':id')
  @ApiResponse({
    status: 200,
    schema: {
      type: 'object',
      properties: {
        id: { type: 'number', example: 1 },
        email: { type: 'string', example: 'mmm@gmail.com' },
        name: { type: 'string', example: 'Test User' },
        createAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({ status: 404, description: '用戶不存在' })
  async getProfile(@Param('id') id: string) {
    return this.userService.getProfile(id);
  }

  @Delete(':id')
  async deleteUser(@Param('id') id: string) {
    return this.userService.deleteUser(id);
  }
}
