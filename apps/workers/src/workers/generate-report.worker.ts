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

    await job.updateProgress(10)

    const report = await prisma.report.findUniqueOrThrow({
      where: { id: report_id },
      include: { client: true },
    })

    await job.updateProgress(30)

    // Fetch performance data for the report period
    const metrics = await prisma.factPerformance.findMany({
      where: {
        client_id,
        date: {
          gte: report.period_start,
          lte: report.period_end,
        },
      },
      orderBy: { date: 'asc' },
    })

    await job.updateProgress(60)

    // TODO: Generate PDF using puppeteer or @react-pdf/renderer
    // and upload to storage, then update file_url
    const fileUrl: string | null = null // placeholder

    await job.updateProgress(90)

    if (fileUrl) {
      await prisma.report.update({
        where: { id: report_id },
        data: { file_url: fileUrl },
      })
    }

    await job.updateProgress(100)
    this.logger.info(`Report ${report_id} processed with ${metrics.length} performance rows`)
  }
}
