import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { ReportsService, CreateReportDto } from './reports.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'
import type { PaginationDto } from '@nexus/shared'

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('clients/:clientId/reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  @ApiOperation({ summary: 'Criar novo relatório' })
  create(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateReportDto,
  ) {
    return this.reportsService.create(clientId, userId, dto)
  }

  @Get()
  @ApiOperation({ summary: 'Listar relatórios do cliente' })
  findAll(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.reportsService.findAll(clientId, pagination)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalhes de um relatório' })
  findOne(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.reportsService.findOne(id, clientId)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar relatório' })
  delete(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.reportsService.delete(id, clientId)
  }
}
