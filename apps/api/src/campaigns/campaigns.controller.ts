import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { CampaignsService } from './campaigns.service'
import { PaginationDto } from '@nexus/shared'

@ApiTags('Campaigns')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('clients/:clientId/campaigns')
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar campanhas do cliente' })
  findAll(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.campaignsService.findAll(clientId, pagination)
  }

  @Get('summary')
  @ApiOperation({ summary: 'Resumo de performance das campanhas' })
  summary(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Query('date_from') dateFrom: string,
    @Query('date_to') dateTo: string,
  ) {
    return this.campaignsService.getPerformanceSummary(
      clientId,
      new Date(dateFrom),
      new Date(dateTo),
    )
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalhes de uma campanha' })
  findOne(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.campaignsService.findOne(id, clientId)
  }
}
