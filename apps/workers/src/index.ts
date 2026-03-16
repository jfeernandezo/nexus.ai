import 'dotenv/config'
import { Logger } from './lib/logger'
import { createRedisConnection } from './lib/redis'
import { SyncCampaignsWorker } from './workers/sync-campaigns.worker'
import { GenerateReportWorker } from './workers/generate-report.worker'
import { GenerateAiInsightWorker } from './workers/generate-ai-insight.worker'
import { setupScheduler } from './scheduler'

const logger = new Logger('Main')

async function main() {
  logger.info('🚀 Nexus Workers starting...')

  // Verify Redis connection
  const redis = createRedisConnection()
  await redis.ping()
  logger.info('✅ Redis connected')

  // Start workers
  const workers = [
    new SyncCampaignsWorker(),
    new GenerateReportWorker(),
    new GenerateAiInsightWorker(),
  ]

  for (const worker of workers) {
    await worker.start()
    logger.info(`✅ Worker started: ${worker.name}`)
  }

  // Start cron scheduler
  setupScheduler()
  logger.info('✅ Scheduler started')

  logger.info('🎉 All workers running. Press Ctrl+C to stop.')

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`${signal} received. Shutting down gracefully...`)
    for (const worker of workers) {
      await worker.stop()
    }
    await redis.quit()
    process.exit(0)
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
}

main().catch((err) => {
  console.error('Fatal error:', err)
  process.exit(1)
})
