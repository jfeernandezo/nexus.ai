import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { ThrottlerModule } from '@nestjs/throttler'
import { CacheModule } from '@nestjs/cache-manager'
import { AuthModule } from './auth/auth.module'
import { AgenciesModule } from './agencies/agencies.module'
import { ClientsModule } from './clients/clients.module'
import { UsersModule } from './users/users.module'
import { CampaignsModule } from './campaigns/campaigns.module'
import { MetricsModule } from './metrics/metrics.module'
import { ReportsModule } from './reports/reports.module'
import { AiModule } from './ai/ai.module'
import { OAuthModule } from './oauth/oauth.module'
import { PrismaModule } from './prisma/prisma.module'

@Module({
  imports: [
    // Config
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),

    // Rate limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60000,  // 1 minute
        limit: 100,  // 100 requests per minute
      },
    ]),

    // Cache (Redis)
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        store: require('cache-manager-ioredis-yet').redisStore,
        url: config.get('REDIS_URL'),
        ttl: 300,
      }),
    }),

    // Core modules
    PrismaModule,
    AuthModule,
    AgenciesModule,
    ClientsModule,
    UsersModule,
    CampaignsModule,
    MetricsModule,
    ReportsModule,
    AiModule,
    OAuthModule,
  ],
})
export class AppModule {}
