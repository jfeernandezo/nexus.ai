import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { RolesGuard } from '../auth/guards/roles.guard'
import { Roles } from '../auth/decorators/roles.decorator'
import { AgenciesService } from './agencies.service'
import type { CreateAgencyDto, UpdateAgencyDto } from '@nexus/shared'

@ApiTags('Agencies')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('agencies')
export class AgenciesController {
  constructor(private readonly agenciesService: AgenciesService) {}

  @Post()
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Criar nova agência (Super Admin)' })
  create(@Body() dto: CreateAgencyDto) {
    return this.agenciesService.create(dto)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Dados da agência' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.agenciesService.findOne(id)
  }

  @Put(':id')
  @Roles('AGENCY_ADMIN')
  @ApiOperation({ summary: 'Atualizar agência' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAgencyDto,
  ) {
    return this.agenciesService.update(id, dto)
  }
}
