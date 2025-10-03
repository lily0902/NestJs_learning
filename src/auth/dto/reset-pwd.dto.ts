import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ResetPwdDto {
  @ApiProperty({
    example: 'mmm@gmail.com',
    description: '用戶郵箱',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    example: 'newpassword123',
    description: '新密碼',
  })
  @IsString()
  @IsNotEmpty()
  newPassword: string;

  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: '重設密碼的 Token',
  })
  @IsString()
  @IsNotEmpty()
  resetToken: string;
}
