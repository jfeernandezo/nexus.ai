import { Queue } from 'bullmq'
import { createRedisConnection } from './redis'
import { QUEUE_NAMES } from '@nexus/shared'
import type {
  SyncCampaignJobData,
  GenerateReportJobData,
  GenerateAiInsightJobData,
} from '@nexus/shared'

const connection = createRedisConnection()

export const syncCampaignsQueue = new Queue<SyncCampaignJobData>(
  QUEUE_NAMES.SYNC_CAMPAIGNS,
  {
    connection,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: { count: 100 },
      removeOnFail: { count: 50 },
    },
  },
)

export const generateReportQueue = new Queue<GenerateReportJobData>(
  QUEUE_NAMES.GENERATE_REPORT,
  {
    connection,
    defaultJobOptions: {
      attempts: 2,
      backoff: { type: 'fixed', delay: 10000 },
      removeOnComplete: { count: 100 },
      removeOnFail: { count: 50 },
    },
  },
)

export const generateAiInsightQueue = new Queue<GenerateAiInsightJobData>(
  QUEUE_NAMES.GENERATE_AI_INSIGHT,
  {
    connection,
    defaultJobOptions: {
      attempts: 2,
      backoff: { type: 'exponential', delay: 3000 },
      removeOnComplete: { count: 200 },
      removeOnFail: { count: 50 },
    },
  },
)
