import cron from 'node-cron'
import { getPrisma } from './lib/prisma'
import { syncCampaignsQueue, generateAiInsightQueue } from './lib/queues'
import { Logger } from './lib/logger'

const logger = new Logger('Scheduler')

export function setupScheduler() {
  // Sync all active credentials every 6 hours
  cron.schedule('0 */6 * * *', async () => {
    logger.info('Running scheduled campaign sync...')
    await scheduleSyncForAllClients()
  })

  // Daily AI insights at 7am
  cron.schedule('0 7 * * *', async () => {
    logger.info('Running daily AI insights generation...')
    await scheduleAiInsightsForAllClients()
  })

  // Refresh expiring OAuth tokens every hour
  cron.schedule('0 * * * *', async () => {
    await refreshExpiringTokens()
  })

  logger.info('Cron jobs registered: sync(*/6h), ai-insights(7am daily), token-refresh(*/1h)')
}

async function scheduleSyncForAllClients() {
  const prisma = getPrisma()

  const credentials = await prisma.oAuthCredential.findMany({
    where: { status: 'ACTIVE' },
    select: {
      id: true,
      client_id: true,
      platform: true,
    },
  })

  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)

  const dateFrom = yesterday.toISOString().split('T')[0]
  const dateTo = today.toISOString().split('T')[0]

  for (const cred of credentials) {
    try {
      await syncCampaignsQueue.add(
        `sync-${cred.platform}-${cred.client_id}`,
        {
          client_id: cred.client_id,
          credential_id: cred.id,
          platform: cred.platform as any,
          date_from: dateFrom,
          date_to: dateTo,
        },
        {
          jobId: `sync-${cred.id}-${dateFrom}`,
          // Deduplicate: don't add if already queued for today
        },
      )
    } catch (error: any) {
      logger.error(`Failed to queue sync for credential ${cred.id}: ${error.message}`)
    }
  }

  logger.info(`Queued sync for ${credentials.length} credentials`)
}

async function scheduleAiInsightsForAllClients() {
  const prisma = getPrisma()

  const clients = await prisma.client.findMany({
    where: { status: 'ACTIVE' },
    select: { id: true, name: true },
  })

  const today = new Date()
  const thirtyDaysAgo = new Date(today)
  thirtyDaysAgo.setDate(today.getDate() - 30)

  // Fetch a system user id per agency for ai feedback authorship
  const agencyAdmins = await prisma.user.findMany({
    where: { role: 'AGENCY_ADMIN' },
    select: { id: true, agency_id: true },
  })
  const adminByAgency = Object.fromEntries(agencyAdmins.map((u) => [u.agency_id, u.id]))

  for (const client of clients) {
    // Build context from recent performance metrics
    const metrics = await prisma.factPerformance.aggregate({
      where: {
        client_id: client.id,
        date: { gte: thirtyDaysAgo, lte: today },
      },
      _sum: {
        impressions: true,
        clicks: true,
        spend: true,
        conversions: true,
        conversion_value: true,
      },
    })

    const spend = Number(metrics._sum.spend ?? 0)
    const revenue = Number(metrics._sum.conversion_value ?? 0)
    const roas = spend > 0 ? (revenue / spend).toFixed(2) : '0'

    const context = `
Cliente: ${client.name}
Período: últimos 30 dias
Investimento total: R$${spend.toFixed(2)}
Receita total: R$${revenue.toFixed(2)}
ROAS: ${roas}x
Impressões: ${Number(metrics._sum.impressions ?? 0).toLocaleString('pt-BR')}
Cliques: ${Number(metrics._sum.clicks ?? 0).toLocaleString('pt-BR')}
Conversões: ${Number(metrics._sum.conversions ?? 0).toFixed(0)}
    `.trim()

    // Find the agency admin id for authorship
    const clientRecord = await prisma.client.findUnique({
      where: { id: client.id },
      select: { agency_id: true },
    })
    const userId = clientRecord ? (adminByAgency[clientRecord.agency_id] ?? agencyAdmins[0]?.id ?? 'system') : 'system'

    await generateAiInsightQueue.add(
      `daily-insight-${client.id}`,
      {
        client_id: client.id,
        context,
        user_id: userId,
      },
      {
        jobId: `daily-insight-${client.id}-${today.toISOString().split('T')[0]}`,
      },
    )
  }

  logger.info(`Queued AI insights for ${clients.length} clients`)
}

async function refreshExpiringTokens() {
  const prisma = getPrisma()

  const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000)

  const expiring = await prisma.oAuthCredential.findMany({
    where: {
      status: 'ACTIVE',
      expires_at: { lte: oneHourFromNow },
      refresh_token: { not: null },
    },
  })

  if (expiring.length === 0) return

  logger.info(`Found ${expiring.length} credentials expiring within 1 hour`)

  for (const cred of expiring) {
    // TODO: Implement platform-specific token refresh
    logger.warn(`Token refresh not implemented for credential ${cred.id} (${cred.platform})`)
  }
}
