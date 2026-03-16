import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { OAuthService } from './oauth.service'
import { Platform } from '@nexus/shared'

@ApiTags('OAuth / Integrações')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('oauth')
export class OAuthController {
  constructor(private readonly oauthService: OAuthService) {}

  @Get('auth-url')
  @ApiOperation({ summary: 'Obter URL de autorização OAuth da plataforma' })
  getAuthUrl(
    @Query('platform') platform: Platform,
    @Query('client_id') clientId: string,
  ) {
    return this.oauthService.getAuthUrl(platform, clientId)
  }

  @Get('credentials')
  @ApiOperation({ summary: 'Listar credenciais OAuth do cliente' })
  getCredentials(@Query('client_id') clientId: string) {
    return this.oauthService.getCredentials(clientId)
  }

  @Delete('credentials/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revogar credencial OAuth' })
  revokeCredential(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('client_id') clientId: string,
  ) {
    return this.oauthService.revokeCredential(id, clientId)
  }
}
