import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { JwtPayload } from 'src/auth/interfaces';
import { SignupSuccessDto } from 'src/auth/dto';

// GET /user/me     Get my profile
// GET /user/:id    Get user by id
// GET /user        Get all users
// DELETE /user/:id Delete user by id

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  // GET /user/me     Get my profile
  async getMe(jwtPayload: JwtPayload): Promise<SignupSuccessDto> {
    try {
      // get user profile by email from jwt payload
      const user = await this.userRepository.findOne({
        where: { email: jwtPayload.email },
      });

      // verify user existence
      if (!user) {
        throw new NotFoundException('User not found');
      }

      // return user profile
      const { hash: _, ...result } = user; // eslint-disable-line @typescript-eslint/no-unused-vars
      return result;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new NotFoundException('User not found');
    }
  }

  // GET /user/:id    Get user by id
  async getProfile(id: string): Promise<SignupSuccessDto> {
    // Get user profile by id
    const user = await this.userRepository.findOne({
      where: { id: id },
    });

    // verify user existence
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // return user profile
    const { hash: _, ...result } = user; // eslint-disable-line @typescript-eslint/no-unused-vars
    return result;
  }

  // GET /user        Get all users
  async getAll(): Promise<SignupSuccessDto[]> {
    const users = await this.userRepository.find();
    return users.map(({ hash: _, ...user }) => user); // eslint-disable-line @typescript-eslint/no-unused-vars
  }

  // DELETE /user/:id Delete user by id
  async deleteUser(id: string): Promise<{ message: string }> {
    //Get user by id
    const user = await this.userRepository.findOne({
      where: { id: id },
    });

    //verify user existence
    if (!user) {
      throw new NotFoundException('User not found');
    }

    //delete user
    await this.userRepository.delete(id);

    // return result
    return { message: 'User deleted successfully' };
  }
}
