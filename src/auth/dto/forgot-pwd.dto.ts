import { IsEmail, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ForgotPwdDto {
  @ApiProperty({
    example: 'mmm@gmail.com',
    description: '用戶郵箱',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;
}
