import { Worker, type Job } from 'bullmq'
import { createRedisConnection } from '../lib/redis'
import { getPrisma } from '../lib/prisma'
import { Logger } from '../lib/logger'
import { QUEUE_NAMES, Platform } from '@nexus/shared'
import type { SyncCampaignJobData } from '@nexus/shared'

export class SyncCampaignsWorker {
  readonly name = QUEUE_NAMES.SYNC_CAMPAIGNS
  private worker: Worker | null = null
  private readonly logger = new Logger('SyncCampaignsWorker')

  async start() {
    this.worker = new Worker<SyncCampaignJobData>(
      this.name,
      async (job) => this.process(job),
      {
        connection: createRedisConnection(),
        concurrency: 3,
      },
    )

    this.worker.on('completed', (job) => {
      this.logger.info(`Job ${job.id} completed: synced ${job.returnvalue?.records ?? 0} records`)
    })

    this.worker.on('failed', (job, err) => {
      this.logger.error(`Job ${job?.id} failed: ${err.message}`, err)
    })
  }

  async stop() {
    await this.worker?.close()
  }

  private async process(job: Job<SyncCampaignJobData>) {
    const { client_id, credential_id, platform, date_from, date_to } = job.data
    const prisma = getPrisma()

    this.logger.info(`Syncing ${platform} for client ${client_id} from ${date_from} to ${date_to}`)

    // Create sync log
    const syncLog = await prisma.syncLog.create({
      data: {
        credential_id,
        status: 'RUNNING',
        started_at: new Date(),
      },
    })

    try {
      await job.updateProgress(10)

      const credential = await prisma.oAuthCredential.findUniqueOrThrow({
        where: { id: credential_id },
      })

      await job.updateProgress(20)

      let recordsSynced = 0

      switch (platform) {
        case Platform.GOOGLE_ADS:
          recordsSynced = await this.syncGoogleAds(credential, client_id, date_from, date_to, job)
          break
        case Platform.META_ADS:
          recordsSynced = await this.syncMetaAds(credential, client_id, date_from, date_to, job)
          break
        case Platform.TIKTOK_ADS:
          recordsSynced = await this.syncTikTokAds(credential, client_id, date_from, date_to, job)
          break
      }

      await prisma.oAuthCredential.update({
        where: { id: credential_id },
        data: { last_synced_at: new Date() },
      })

      await prisma.syncLog.update({
        where: { id: syncLog.id },
        data: {
          status: 'SUCCESS',
          records_synced: recordsSynced,
          finished_at: new Date(),
        },
      })

      await job.updateProgress(100)
      return { records: recordsSynced }
    } catch (error: any) {
      await prisma.syncLog.update({
        where: { id: syncLog.id },
        data: {
          status: 'FAILED',
          error_msg: error.message,
          finished_at: new Date(),
        },
      })
      throw error
    }
  }

  private async syncGoogleAds(
    credential: any,
    clientId: string,
    dateFrom: string,
    dateTo: string,
    job: Job,
  ): Promise<number> {
    // TODO: Implement Google Ads API integration
    this.logger.info('Google Ads sync not yet implemented — skipping')
    await job.updateProgress(90)
    return 0
  }

  private async syncMetaAds(
    credential: any,
    clientId: string,
    dateFrom: string,
    dateTo: string,
    job: Job,
  ): Promise<number> {
    // TODO: Implement Meta Graph API integration
    this.logger.info('Meta Ads sync not yet implemented — skipping')
    await job.updateProgress(90)
    return 0
  }

  private async syncTikTokAds(
    credential: any,
    clientId: string,
    dateFrom: string,
    dateTo: string,
    job: Job,
  ): Promise<number> {
    // TODO: Implement TikTok Ads API integration
    this.logger.info('TikTok Ads sync not yet implemented — skipping')
    await job.updateProgress(90)
    return 0
  }
}
