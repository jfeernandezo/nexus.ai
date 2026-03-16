import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { MetricsService } from './metrics.service'

@ApiTags('Metrics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get('timeseries')
  @ApiOperation({ summary: 'Série temporal de métricas' })
  timeSeries(
    @Query('client_id') clientId: string,
    @Query('date_from') dateFrom: string,
    @Query('date_to') dateTo: string,
    @Query('platforms') platforms?: string,
  ) {
    return this.metricsService.getTimeSeries({
      client_id: clientId,
      date_from: dateFrom,
      date_to: dateTo,
      platforms: platforms?.split(',') as any,
      group_by: 'day',
      compare: false,
    })
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Resumo do dashboard com comparação de período' })
  dashboard(
    @Query('client_id') clientId: string,
    @Query('date_from') dateFrom: string,
    @Query('date_to') dateTo: string,
  ) {
    return this.metricsService.getDashboardSummary(clientId, dateFrom, dateTo)
  }
}
