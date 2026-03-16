import { Worker, type Job } from 'bullmq'
import { createRedisConnection } from '../lib/redis'
import { getPrisma } from '../lib/prisma'
import { Logger } from '../lib/logger'
import { QUEUE_NAMES } from '@nexus/shared'
import type { GenerateAiInsightJobData } from '@nexus/shared'

export class GenerateAiInsightWorker {
  readonly name = QUEUE_NAMES.GENERATE_AI_INSIGHT
  private worker: Worker | null = null
  private readonly logger = new Logger('GenerateAiInsightWorker')

  async start() {
    this.worker = new Worker<GenerateAiInsightJobData>(
      this.name,
      async (job) => this.process(job),
      {
        connection: createRedisConnection(),
        concurrency: 2,
        limiter: {
          max: 10,
          duration: 60000, // 10 AI calls per minute
        },
      },
    )

    this.worker.on('completed', (job) => {
      this.logger.info(`AI insight generated for client ${job.data.client_id}`)
    })

    this.worker.on('failed', (job, err) => {
      this.logger.error(`AI insight failed for client ${job?.data.client_id}`, err)
    })
  }

  async stop() {
    await this.worker?.close()
  }

  private async process(job: Job<GenerateAiInsightJobData>) {
    const { client_id, report_id, context, user_id } = job.data
    const prisma = getPrisma()

    this.logger.info(`Generating AI insight for client ${client_id}`)

    const prompt = `Analise os dados de campanha de mídia paga a seguir e forneça insights detalhados e recomendações acionáveis em português brasileiro:\n\n${context}`

    const apiKey = process.env.ANTHROPIC_API_KEY

    let content = ''
    let model = 'claude-sonnet-4-6'
    let tokensUsed = 0

    if (apiKey) {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 2000,
          system:
            'Você é um especialista sênior em mídia paga (Google Ads, Meta Ads, TikTok Ads). Analise os dados fornecidos e gere insights acionáveis e específicos em português.',
          messages: [{ role: 'user', content: prompt }],
        }),
      })

      if (!response.ok) {
        throw new Error(`Anthropic API error: ${response.status} ${response.statusText}`)
      }

      const data = (await response.json()) as any
      content = data.content[0].text
      tokensUsed = data.usage.input_tokens + data.usage.output_tokens
    } else {
      content = `## Insight Automático\n\nAnálise gerada para o cliente.\n\nContexto analisado: ${context.substring(0, 200)}...`
      model = 'mock'
    }

    await prisma.aiInsight.create({
      data: {
        client_id,
        report_id: report_id ?? null,
        prompt,
        content,
        model,
        tokens_used: tokensUsed,
      },
    })

    return { tokens_used: tokensUsed }
  }
}
