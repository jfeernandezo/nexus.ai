import { Injectable, NestMiddleware } from '@nestjs/common'
import type { FastifyRequest, FastifyReply } from 'fastify'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'

// Injeta req.tenant = { agencyId, userId, role } em requests autenticadas
// Rotas públicas (sem Authorization header) passam sem erro
@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  use(req: FastifyRequest['raw'] & { tenant?: any }, _res: FastifyReply['raw'], next: () => void) {
    const authHeader = (req as any).headers?.authorization as string | undefined

    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7)
      try {
        const payload = this.jwt.verify<{
          sub: string
          agency_id: string
          role: string
          email: string
          client_id?: string | null
        }>(token, {
          secret: this.config.get<string>('JWT_SECRET'),
        })
        ;(req as any).tenant = {
          userId: payload.sub,
          agencyId: payload.agency_id,
          role: payload.role,
          email: payload.email,
          clientId: payload.client_id ?? null,
        }
      } catch {
        // Token inválido ou expirado — deixa o JwtAuthGuard rejeitar
      }
    }

    next()
  }
}
