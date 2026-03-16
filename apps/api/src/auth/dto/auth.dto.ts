import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  Matches,
  IsEnum,
  IsOptional,
} from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { UserRole } from '@nexus/shared'

export class RegisterAgencyDto {
  @ApiProperty({ example: 'Minha Agência Digital' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  agencyName!: string

  @ApiProperty({ example: 'admin@minhaagencia.com' })
  @IsEmail()
  email!: string

  @ApiProperty({ example: 'João Silva' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string

  @ApiProperty({ example: 'Senha@123' })
  @IsString()
  @MinLength(8)
  @Matches(/[A-Z]/, { message: 'Senha deve conter ao menos uma letra maiúscula' })
  @Matches(/[0-9]/, { message: 'Senha deve conter ao menos um número' })
  password!: string
}

export class LoginDto {
  @ApiProperty({ example: 'admin@nexus.ai' })
  @IsEmail()
  email!: string

  @ApiProperty({ example: 'Admin@123456' })
  @IsString()
  @MinLength(8)
  password!: string
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  refresh_token!: string
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'usuario@email.com' })
  @IsEmail()
  email!: string
}

export class ResetPasswordDto {
  @ApiProperty()
  @IsString()
  token!: string

  @ApiProperty({ example: 'NovaSenha@123' })
  @IsString()
  @MinLength(8)
  @Matches(/[A-Z]/, { message: 'Senha deve conter ao menos uma letra maiúscula' })
  @Matches(/[0-9]/, { message: 'Senha deve conter ao menos um número' })
  password!: string
}

export class VerifyEmailDto {
  @ApiProperty()
  @IsString()
  token!: string
}

export class InviteUserDto {
  @ApiProperty({ example: 'novo@email.com' })
  @IsEmail()
  email!: string

  @ApiPropertyOptional({ enum: UserRole, default: UserRole.AGENCY_MEMBER })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole
}
