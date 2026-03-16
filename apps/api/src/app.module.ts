import { Module, NestModule, MiddlewareConsumer, RequestMethod } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler'
import { CacheModule } from '@nestjs/cache-manager'
import { APP_GUARD } from '@nestjs/core'
import { AuthModule } from './auth/auth.module'
import { AgenciesModule } from './agencies/agencies.module'
import { ClientsModule } from './clients/clients.module'
import { UsersModule } from './users/users.module'
import { CampaignsModule } from './campaigns/campaigns.module'
import { MetricsModule } from './metrics/metrics.module'
import { ReportsModule } from './reports/reports.module'
import { AiModule } from './ai/ai.module'
import { IntegrationsModule } from './integrations/integrations.module'
import { PrismaModule } from './prisma/prisma.module'
import { RedisModule } from './redis/redis.module'
import { EmailModule } from './email/email.module'
import { TenantMiddleware } from './common/middleware/tenant.middleware'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '../../.env', '.env'],
    }),

    // Rate limiting global (5 req/min no login, 100 default)
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 100,
      },
    ]),

    // Cache Redis
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        store: require('cache-manager-ioredis-yet').redisStore,
        url: config.get('REDIS_URL'),
        ttl: 300,
      }),
    }),

    // Core
    PrismaModule,
    RedisModule,
    EmailModule,

    // Feature modules
    AuthModule,
    AgenciesModule,
    ClientsModule,
    UsersModule,
    CampaignsModule,
    MetricsModule,
    ReportsModule,
    AiModule,
    IntegrationsModule,
  ],
  providers: [
    // ThrottlerGuard global
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // TenantMiddleware em todas as rotas (extrai agencyId do JWT sem bloquear)
    consumer
      .apply(TenantMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL })
  }
}
