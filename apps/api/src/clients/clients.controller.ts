import {
  Controller,
  Get,
  Post,
  Put,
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
import { ClientsService } from './clients.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'
import type { CreateClientDto, UpdateClientDto, PaginationDto } from '@nexus/shared'

@ApiTags('Clients')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('agencies/:agencyId/clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Post()
  @ApiOperation({ summary: 'Criar novo cliente' })
  create(
    @Param('agencyId', ParseUUIDPipe) agencyId: string,
    @Body() dto: CreateClientDto,
  ) {
    return this.clientsService.create(agencyId, dto)
  }

  @Get()
  @ApiOperation({ summary: 'Listar clientes da agência' })
  findAll(
    @Param('agencyId', ParseUUIDPipe) agencyId: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.clientsService.findAll(agencyId, pagination)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalhes de um cliente' })
  findOne(
    @Param('agencyId', ParseUUIDPipe) agencyId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.clientsService.findOne(id, agencyId)
  }

  @Put(':id')
  @ApiOperation({ summary: 'Atualizar cliente' })
  update(
    @Param('agencyId', ParseUUIDPipe) agencyId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateClientDto,
  ) {
    return this.clientsService.update(id, agencyId, dto)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Arquivar cliente' })
  remove(
    @Param('agencyId', ParseUUIDPipe) agencyId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.clientsService.remove(id, agencyId)
  }
}
