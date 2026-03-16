import { Module } from '@nestjs/common'
import { IntegrationsController } from './integrations.controller'
import { IntegrationsService } from './integrations.service'
import { EncryptionService } from './encryption.service'
import { TokenRefreshService } from './token-refresh.service'
import { PrismaModule } from '../prisma/prisma.module'
import { RedisModule } from '../redis/redis.module'

@Module({
  imports: [PrismaModule, RedisModule],
  controllers: [IntegrationsController],
  providers: [IntegrationsService, EncryptionService, TokenRefreshService],
  exports: [IntegrationsService, EncryptionService, TokenRefreshService],
})
export class IntegrationsModule {}
