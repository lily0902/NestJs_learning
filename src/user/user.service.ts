import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { JwtPayload } from 'src/auth/interfaces';
import { SignupSuccessDto } from 'src/auth/dto';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async getMe(jwtPayload: JwtPayload): Promise<SignupSuccessDto> {
    try {
      const user = await this.userRepository.findOne({
        where: { email: jwtPayload.email },
      });
      if (!user) {
        throw new NotFoundException('User not found');
      }
      const { hash: _, ...result } = user; // eslint-disable-line @typescript-eslint/no-unused-vars
      return result;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new NotFoundException('User not found');
    }
  }

  async getProfile(id: string): Promise<SignupSuccessDto> {
    const parsedId = parseInt(id, 10);
    if (isNaN(parsedId)) {
      throw new NotFoundException('Invalid user ID');
    }

    const user = await this.userRepository.findOne({
      where: { id: parsedId },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    const { hash: _, ...result } = user; // eslint-disable-line @typescript-eslint/no-unused-vars
    return result;
  }

  async getAll(): Promise<SignupSuccessDto[]> {
    const users = await this.userRepository.find();
    return users.map(({ hash: _, ...user }) => user); // eslint-disable-line @typescript-eslint/no-unused-vars
  }

  async deleteUser(id: string): Promise<{ message: string }> {
    const parsedId = parseInt(id, 10);
    if (isNaN(parsedId)) {
      throw new NotFoundException('Invalid user ID');
    }

    const user = await this.userRepository.findOne({
      where: { id: parsedId },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.userRepository.delete(parsedId);
    return { message: 'User deleted successfully' };
  }
}
