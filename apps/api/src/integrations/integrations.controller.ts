import {
  Controller,
  Get,
  Delete,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { IntegrationsService, OAuthPlatform } from './integrations.service'
import { SkipThrottle } from '@nestjs/throttler'

const VALID_PLATFORMS: OAuthPlatform[] = ['google', 'meta', 'tiktok']

function assertPlatform(p: string): asserts p is OAuthPlatform {
  if (!VALID_PLATFORMS.includes(p as OAuthPlatform)) {
    throw new BadRequestException(
      `Plataforma inválida: "${p}". Use: ${VALID_PLATFORMS.join(', ')}`,
    )
  }
}

@ApiTags('Integrations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('integrations')
export class IntegrationsController {
  constructor(private readonly integrationsService: IntegrationsService) {}

  // ──────────────────────────────────────────
  // GET /integrations/:platform/connect
  // Returns { url } — frontend handles the redirect
  // ──────────────────────────────────────────
  @Get(':platform/connect')
  @SkipThrottle()
  @ApiOperation({ summary: 'Gera URL de autorização OAuth para a plataforma' })
  @ApiQuery({ name: 'client_id', required: true, type: String })
  async connect(
    @Param('platform') platform: string,
    @Query('client_id', ParseUUIDPipe) clientId: string,
  ) {
    assertPlatform(platform)
    const url = await this.integrationsService.getConnectUrl(platform, clientId)
    return { url }
  }

  // ──────────────────────────────────────────
  // GET /integrations/:platform/callback
  // Called by the frontend callback page after the OAuth redirect
  // ──────────────────────────────────────────
  @Get(':platform/callback')
  @SkipThrottle()
  @ApiOperation({ summary: 'Processa o código OAuth e salva a credencial' })
  async callback(
    @Param('platform') platform: string,
    @Query('code') code: string,
    @Query('state') state: string,
  ) {
    assertPlatform(platform)
    if (!code)  throw new BadRequestException('Parâmetro "code" ausente na callback OAuth')
    if (!state) throw new BadRequestException('Parâmetro "state" ausente na callback OAuth')
    return this.integrationsService.handleCallback(platform, code, state)
  }

  // ──────────────────────────────────────────
  // GET /integrations?client_id=xxx
  // ──────────────────────────────────────────
  @Get()
  @ApiOperation({ summary: 'Lista todas as credenciais OAuth do cliente' })
  @ApiQuery({ name: 'client_id', required: true, type: String })
  list(@Query('client_id', ParseUUIDPipe) clientId: string) {
    return this.integrationsService.listCredentials(clientId)
  }

  // ──────────────────────────────────────────
  // DELETE /integrations/:id?client_id=xxx
  // ──────────────────────────────────────────
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoga e deleta a credencial OAuth' })
  delete(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('client_id', ParseUUIDPipe) clientId: string,
  ) {
    return this.integrationsService.deleteCredential(id, clientId)
  }
}
