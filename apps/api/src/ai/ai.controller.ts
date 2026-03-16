import { Controller, Get, Post, Body, Param, Query, UseGuards, ParseUUIDPipe } from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { AiService } from './ai.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('AI Insights')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('insights')
  @ApiOperation({ summary: 'Gerar insight de IA para campanhas' })
  generate(
    @CurrentUser('id') userId: string,
    @Body() body: { client_id: string; context: string; prompt: string },
  ) {
    return this.aiService.generateInsight({ ...body, clientId: body.client_id, userId })
  }

  @Get('insights')
  @ApiOperation({ summary: 'Listar insights de IA do cliente' })
  list(
    @Query('client_id') clientId: string,
    @Query('limit') limit?: number,
  ) {
    return this.aiService.getInsights(clientId, limit)
  }

  @Post('feedback/:id')
  @ApiOperation({ summary: 'Avaliar resposta de IA' })
  feedback(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @Body() body: { rating: number; correction?: string },
  ) {
    return this.aiService.submitFeedback(id, userId, body.rating, body.correction)
  }
}
