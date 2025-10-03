import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from 'src/auth/guards/auth.guard';
import { GetUser } from 'src/auth/decorator/get-user.decorator';
import { User } from './entities/user.entity';
import { UserService } from './user.service';
import * as interfaces from 'src/auth/interfaces';

@UseGuards(AuthGuard)
@Controller('user')
export class UserControllers {
  constructor(private userService: UserService) {}

  @Get('me')
  async getMe(@GetUser() jwtPayload: interfaces.JwtPayload): Promise<User> {
    return this.userService.getMe(jwtPayload);
  }
}
