import { IsEmail, IsString, MinLength } from 'class-validator'
import { ApiProperty } from '@nestjs/swagger'

export class LoginDto {
  @ApiProperty({ example: 'admin@nexus.ai' })
  @IsEmail()
  email: string

  @ApiProperty({ example: 'Admin@123456' })
  @IsString()
  @MinLength(8)
  password: string
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  refresh_token: string
}
