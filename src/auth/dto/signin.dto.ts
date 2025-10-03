import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SigninDto {
  @ApiProperty({
    example: 'mmm@gmail.com',
    description: '用戶郵箱',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    example: '123',
    description: '用戶密碼',
  })
  @IsString()
  @IsNotEmpty()
  password: string;
}
