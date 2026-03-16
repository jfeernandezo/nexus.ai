import { Worker, type Job } from 'bullmq'
import { createRedisConnection } from '../lib/redis'
import { getPrisma } from '../lib/prisma'
import { Logger } from '../lib/logger'
import { QUEUE_NAMES } from '@nexus/shared'
import type { GenerateReportJobData } from '@nexus/shared'

export class GenerateReportWorker {
  readonly name = QUEUE_NAMES.GENERATE_REPORT
  private worker: Worker | null = null
  private readonly logger = new Logger('GenerateReportWorker')

  async start() {
    this.worker = new Worker<GenerateReportJobData>(
      this.name,
      async (job) => this.process(job),
      {
        connection: createRedisConnection(),
        concurrency: 2,
      },
    )

    this.worker.on('completed', (job) => {
      this.logger.info(`Report ${job.data.report_id} generated successfully`)
    })

    this.worker.on('failed', (job, err) => {
      this.logger.error(`Report generation failed for ${job?.data.report_id}`, err)
    })
  }

  async stop() {
    await this.worker?.close()
  }

  private async process(job: Job<GenerateReportJobData>) {
    const { report_id, client_id } = job.data
    const prisma = getPrisma()

    this.logger.info(`Generating report ${report_id}`)

    // Mark as generating
    await prisma.report.update({
      where: { id: report_id },
      data: { status: 'GENERATING' },
    })

    try {
      await job.updateProgress(10)

      const report = await prisma.report.findUniqueOrThrow({
        where: { id: report_id },
        include: { client: true },
      })

      await job.updateProgress(30)

      // Fetch metrics for report period
      const metrics = await prisma.factMetricDaily.findMany({
        where: {
          campaign: { client_id },
          date: {
            gte: report.date_from,
            lte: report.date_to,
          },
        },
        include: {
          campaign: {
            select: { platform: true, campaign_name: true },
          },
        },
        orderBy: { date: 'asc' },
      })

      await job.updateProgress(60)

      // TODO: Generate PDF using puppeteer or @react-pdf/renderer
      // For now, create a placeholder PDF URL
      const pdfUrl = null // placeholder

      await job.updateProgress(90)

      // Mark as ready
      await prisma.report.update({
        where: { id: report_id },
        data: {
          status: 'READY',
          pdf_url: pdfUrl,
          generated_at: new Date(),
        },
      })

      await job.updateProgress(100)
      this.logger.info(`Report ${report_id} completed with ${metrics.length} metric rows`)
    } catch (error: any) {
      await prisma.report.update({
        where: { id: report_id },
        data: { status: 'FAILED', error_msg: error.message },
      })
      throw error
    }
  }
}
