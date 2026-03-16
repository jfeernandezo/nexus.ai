import { Controller, Get, Post, Body, Param, UseGuards, ParseUUIDPipe } from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { UsersService } from './users.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'
import type { RegisterDto } from '@nexus/shared'

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'Listar usuários da agência' })
  findAll(@CurrentUser('agency_id') agencyId: string) {
    return this.usersService.findAll(agencyId)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Dados de um usuário' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findOne(id)
  }
}
