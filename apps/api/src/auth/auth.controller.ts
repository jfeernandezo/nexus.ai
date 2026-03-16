import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Get,
  Param,
  UseGuards,
} from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger'
import { AuthService } from './auth.service'
import { JwtAuthGuard } from './guards/jwt-auth.guard'
import { Public } from './decorators/public.decorator'
import { CurrentUser } from './decorators/current-user.decorator'
import {
  RegisterAgencyDto,
  LoginDto,
  RefreshTokenDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto/auth.dto'

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // ─── Registro ─────────────────────────────────────────────────
  @Public()
  @Post('register-agency')
  @ApiOperation({ summary: 'Cria agência + usuário admin em uma transação' })
  @ApiResponse({ status: 201, description: 'Agência criada, tokens emitidos' })
  @ApiResponse({ status: 409, description: 'Email já cadastrado' })
  async registerAgency(@Body() dto: RegisterAgencyDto) {
    return this.authService.registerAgency(dto)
  }

  // ─── Login (5 tentativas/min por IP) ──────────────────────────
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @ApiOperation({ summary: 'Autenticar usuário' })
  @ApiResponse({ status: 200, description: 'Tokens emitidos' })
  @ApiResponse({ status: 401, description: 'Credenciais inválidas' })
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto)
  }

  // ─── Refresh ──────────────────────────────────────────────────
  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotaciona o refresh token' })
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshToken(dto.refresh_token)
  }

  // ─── Logout ───────────────────────────────────────────────────
  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoga todos os refresh tokens do usuário' })
  async logout(@CurrentUser('sub') userId: string) {
    return this.authService.logout(userId)
  }

  // ─── Forgot Password ──────────────────────────────────────────
  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { ttl: 60_000, limit: 3 } })
  @ApiOperation({ summary: 'Envia email de reset de senha' })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.authService.forgotPassword(dto)
    return { message: 'Se o email existir, você receberá as instruções em breve.' }
  }

  // ─── Reset Password ───────────────────────────────────────────
  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Redefine a senha com token de reset' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.authService.resetPassword(dto)
    return { message: 'Senha redefinida com sucesso.' }
  }

  // ─── Verify Email ─────────────────────────────────────────────
  @Public()
  @Post('verify-email/:token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirma o email do usuário' })
  async verifyEmail(@Param('token') token: string) {
    await this.authService.verifyEmail(token)
    return { message: 'Email verificado com sucesso.' }
  }

  // ─── Me ───────────────────────────────────────────────────────
  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Dados do usuário autenticado' })
  async me(@CurrentUser() user: any) {
    return user
  }
}
