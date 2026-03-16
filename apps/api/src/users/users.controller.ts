import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { RolesGuard } from '../auth/guards/roles.guard'
import { Roles } from '../auth/decorators/roles.decorator'
import { CurrentUser } from '../auth/decorators/current-user.decorator'
import { Public } from '../auth/decorators/public.decorator'
import { UsersService } from './users.service'
import { InviteUserDto } from '../auth/dto/auth.dto'

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles('SUPER_ADMIN', 'AGENCY_ADMIN')
  @ApiOperation({ summary: 'Listar usuários da agência' })
  findAll(@CurrentUser('agency_id') agencyId: string) {
    return this.usersService.findAll(agencyId)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Dados de um usuário' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('agency_id') agencyId: string,
  ) {
    return this.usersService.findOne(id, agencyId)
  }

  @Post('invite')
  @Roles('SUPER_ADMIN', 'AGENCY_ADMIN')
  @ApiOperation({ summary: 'Convidar usuário por email' })
  invite(
    @CurrentUser('agency_id') agencyId: string,
    @CurrentUser('id') inviterId: string,
    @Body() dto: InviteUserDto,
  ) {
    return this.usersService.invite(agencyId, inviterId, dto)
  }

  @Public()
  @Post('accept-invite')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Aceitar convite e criar conta' })
  acceptInvite(
    @Body() body: { token: string; name: string; password: string },
  ) {
    return this.usersService.acceptInvite(body.token, body.name, body.password)
  }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'AGENCY_ADMIN')
  @ApiOperation({ summary: 'Atualizar role ou dados do usuário' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('agency_id') agencyId: string,
    @CurrentUser('id') requesterId: string,
    @Body() body: { role?: string; name?: string; avatar_url?: string },
  ) {
    return this.usersService.update(id, agencyId, requesterId, body)
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'AGENCY_ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Desativar usuário' })
  deactivate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('agency_id') agencyId: string,
    @CurrentUser('id') requesterId: string,
  ) {
    return this.usersService.deactivate(id, agencyId, requesterId)
  }
}
