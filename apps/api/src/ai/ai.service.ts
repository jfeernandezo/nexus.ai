import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async generateInsight(params: {
    clientId: string
    reportId?: string
    context: string
    prompt: string
    userId: string
  }) {
    const { clientId, reportId, context, prompt, userId } = params

    // Build system prompt
    const systemPrompt = `Você é um especialista em mídia paga e performance digital.
Analise os dados de campanha fornecidos e gere insights acionáveis em português.
Seja específico, use os números reais dos dados, e forneça recomendações práticas.
Contexto dos dados: ${context}`

    let content = ''
    let model = 'claude-sonnet-4-6'
    let tokensUsed = 0

    try {
      const anthropicKey = this.config.get<string>('ANTHROPIC_API_KEY')

      if (!anthropicKey) {
        // Fallback: mock response for development
        content = this.getMockInsight(context)
        tokensUsed = 0
        model = 'mock'
      } else {
        // Call Claude API via fetch (avoid heavy SDK dependency at module level)
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': anthropicKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-6',
            max_tokens: 1500,
            system: systemPrompt,
            messages: [{ role: 'user', content: prompt }],
          }),
        })

        if (!response.ok) throw new Error(`AI API error: ${response.statusText}`)

        const data = await response.json() as any
        content = data.content[0].text
        tokensUsed = data.usage.input_tokens + data.usage.output_tokens
      }
    } catch (error) {
      this.logger.error('AI generation failed:', error)
      content = this.getMockInsight(context)
      model = 'fallback'
    }

    // Persist insight
    return this.prisma.aiInsight.create({
      data: {
        client_id: clientId,
        report_id: reportId ?? null,
        prompt,
        content,
        model,
        tokens_used: tokensUsed,
      },
    })
  }

  async getInsights(clientId: string, limit = 10) {
    return this.prisma.aiInsight.findMany({
      where: { client_id: clientId },
      orderBy: { created_at: 'desc' },
      take: limit,
    })
  }

  private getMockInsight(context: string): string {
    return `## Análise de Performance

Com base nos dados analisados, identificamos os seguintes pontos principais:

**Destaques Positivos:**
- As campanhas estão apresentando métricas dentro do esperado para o período
- O CTR demonstra bom engajamento com o público-alvo definido

**Pontos de Atenção:**
- Monitore a frequência de exibição dos anúncios para evitar saturação do público
- Considere expandir os conjuntos de anúncios que estão performando acima da média

**Recomendações:**
1. Aumente o orçamento nas campanhas com ROAS acima de 3x
2. Pause os anúncios com CTR abaixo de 0.5%
3. Teste novos criativos para combater a fadiga de anúncios

*Contexto analisado: ${context.substring(0, 100)}...*`
  }
}
