import {
  PrismaClient,
  UserRole,
  AgencyPlan,
  Platform,
  ReportType,
  SourceType,
  KnowledgeStatus,
} from '@prisma/client'
import * as bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // ──────────────────────────────────────────
  // Agency
  // ──────────────────────────────────────────
  const agency = await prisma.agency.upsert({
    where: { slug: 'demo-agency' },
    update: {},
    create: {
      name: 'Demo Agency',
      slug: 'demo-agency',
      plan: AgencyPlan.GROWTH,
      brand_settings: {
        logo: null,
        primaryColor: '#6366f1',
        secondaryColor: '#8b5cf6',
        favicon: null,
      },
    },
  })
  console.log('✅ Agency:', agency.name)

  // ──────────────────────────────────────────
  // AI Settings (por agência)
  // ──────────────────────────────────────────
  await prisma.aiSettings.upsert({
    where: { agency_id: agency.id },
    update: {},
    create: {
      agency_id: agency.id,
      llm_provider: 'anthropic',
      llm_model: 'claude-sonnet-4-6',
      api_key: process.env.ANTHROPIC_API_KEY ?? 'configure-me',
      embed_provider: 'openai',
      embed_model: 'text-embedding-3-small',
      embed_api_key: process.env.EMBED_API_KEY ?? process.env.OPENAI_API_KEY ?? 'configure-me',
      settings: {
        temperature: 0.3,
        max_tokens: 2000,
        system_prompt:
          'Você é um especialista em mídia paga. Analise dados e forneça insights acionáveis em português.',
      },
    },
  })
  console.log('✅ AI Settings configurado')

  // ──────────────────────────────────────────
  // Users
  // ──────────────────────────────────────────
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@nexus.ai' },
    update: {},
    create: {
      agency_id: agency.id,
      email: 'admin@nexus.ai',
      name: 'Nexus Admin',
      role: UserRole.SUPER_ADMIN,
      password_hash: await bcrypt.hash('Admin@123456', 12),
    },
  })
  console.log('✅ Super Admin:', superAdmin.email)

  const agencyAdmin = await prisma.user.upsert({
    where: { email: 'manager@demo-agency.com' },
    update: {},
    create: {
      agency_id: agency.id,
      email: 'manager@demo-agency.com',
      name: 'Agency Manager',
      role: UserRole.AGENCY_ADMIN,
      password_hash: await bcrypt.hash('Manager@123456', 12),
    },
  })
  console.log('✅ Agency Admin:', agencyAdmin.email)

  // ──────────────────────────────────────────
  // Client
  // ──────────────────────────────────────────
  const client = await prisma.client.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      agency_id: agency.id,
      name: 'Acme Corp',
      industry: 'E-commerce',
      settings: {
        timezone: 'America/Sao_Paulo',
        currency: 'BRL',
        fiscal_year_start: 1,
      },
    },
  })
  console.log('✅ Client:', client.name)

  const clientViewer = await prisma.user.upsert({
    where: { email: 'viewer@acmecorp.com' },
    update: {},
    create: {
      agency_id: agency.id,
      client_id: client.id,
      email: 'viewer@acmecorp.com',
      name: 'Client Viewer',
      role: UserRole.CLIENT_VIEWER,
      password_hash: await bcrypt.hash('Viewer@123456', 12),
    },
  })
  console.log('✅ Client Viewer:', clientViewer.email)

  // ──────────────────────────────────────────
  // Dim Campaign Structure (exemplos)
  // ──────────────────────────────────────────
  // Prisma não suporta null em chaves compostas @@unique no where do upsert
  // — usamos findFirst + createMany com skipDuplicates como workaround
  const existing = await prisma.dimCampaignStructure.findFirst({
    where: {
      client_id: client.id,
      platform: Platform.META_ADS,
      campaign_id: 'demo_camp_001',
      adset_id: null,
      ad_id: null,
    },
  })
  const campaign = existing ?? await prisma.dimCampaignStructure.create({
    data: {
      client_id: client.id,
      platform: Platform.META_ADS,
      campaign_id: 'demo_camp_001',
      campaign_name: 'Black Friday 2024 — Conversões',
      campaign_obj: 'SALES',
      first_seen_at: new Date('2024-11-01'),
      last_seen_at: new Date('2024-11-30'),
    },
  })
  console.log('✅ Campaign structure seeded')

  // ──────────────────────────────────────────
  // Fact Performance (30 dias de dados simulados)
  // ──────────────────────────────────────────
  const today = new Date()
  const performanceRecords = []

  for (let i = 29; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(today.getDate() - i)
    const dateStr = date.toISOString().split('T')[0]

    // Simula variação diária
    const base = 1 + Math.sin(i / 5) * 0.3
    const spend = +(800 * base).toFixed(2)
    const impressions = Math.floor(50000 * base)
    const clicks = Math.floor(impressions * 0.025)
    const conversions = +(clicks * 0.04).toFixed(2)
    const revenue = +(conversions * 120).toFixed(2)

    performanceRecords.push({
      client_id: client.id,
      platform: Platform.META_ADS,
      ad_id: 'demo_ad_001',
      date: new Date(dateStr),
      impressions: BigInt(impressions),
      clicks: BigInt(clicks),
      spend: spend,
      conversion_value: revenue,
      conversions: conversions,
      reach: BigInt(Math.floor(impressions * 0.8)),
      frequency: +((impressions / (impressions * 0.8)) || 1.25).toFixed(4),
      ctr: +((clicks / impressions) * 100).toFixed(6),
      cpc: clicks > 0 ? +(spend / clicks).toFixed(6) : 0,
      cpm: +(spend / impressions * 1000).toFixed(6),
      roas: spend > 0 ? +(revenue / spend).toFixed(4) : 0,
      cpa: conversions > 0 ? +(spend / conversions).toFixed(6) : 0,
    })
  }

  await prisma.factPerformance.createMany({
    data: performanceRecords,
    skipDuplicates: true,
  })
  console.log(`✅ ${performanceRecords.length} dias de performance inseridos`)

  // ──────────────────────────────────────────
  // Knowledge Document (exemplo)
  // ──────────────────────────────────────────
  await prisma.knowledgeDocument.upsert({
    where: { id: '00000000-0000-0000-0000-000000000010' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000010',
      client_id: client.id,
      title: 'Guia de Melhores Práticas — Meta Ads Acme Corp',
      source_type: SourceType.MANUAL,
      version_group: 'meta-ads-guide',
      is_active: true,
      chunk_count: 0,
      status: KnowledgeStatus.PENDING,
      created_by: agencyAdmin.id,
    },
  })
  console.log('✅ Knowledge document criado')

  // ──────────────────────────────────────────
  // Success Case (exemplo)
  // ──────────────────────────────────────────
  const existingCase = await prisma.successCase.findFirst({
    where: { client_id: client.id, campaign_id: 'demo_camp_001' },
  })
  if (!existingCase) {
    await prisma.successCase.create({
      data: {
        client_id: client.id,
        platform: Platform.META_ADS,
        campaign_id: 'demo_camp_001',
        campaign_name: 'Black Friday 2024 — Conversões',
        period_start: new Date('2024-11-01'),
        period_end: new Date('2024-11-30'),
        roas: 4.2,
        cpa: 28.5,
        total_spend: 24000,
        summary:
          'Campanha de Black Friday com ROAS 4.2x. Público lookalike 1% de compradores dos últimos 90 dias performou 62% melhor que interesses. Criativos em vídeo 15s superaram imagens estáticas em 40% no CTR.',
        targeting_json: {
          audience_type: 'lookalike',
          lookalike_source: 'purchasers_90d',
          lookalike_percent: 1,
          placements: ['feed', 'reels'],
          age_min: 25,
          age_max: 45,
          locations: ['BR'],
        },
      },
    })
  }
  console.log('✅ Success case criado')

  // ──────────────────────────────────────────
  // Report (exemplo)
  // ──────────────────────────────────────────
  const existingReport = await prisma.report.findFirst({
    where: {
      client_id: client.id,
      period_start: new Date('2024-11-01'),
      period_end: new Date('2024-11-30'),
    },
  })
  if (!existingReport) {
    await prisma.report.create({
      data: {
        client_id: client.id,
        period_start: new Date('2024-11-01'),
        period_end: new Date('2024-11-30'),
        type: ReportType.PERFORMANCE,
        file_url: null,
        generated_by: agencyAdmin.id,
      },
    })
  }
  console.log('✅ Report criado')

  // ──────────────────────────────────────────
  // Summary
  // ──────────────────────────────────────────
  console.log('\n🎉 Seed concluído!\n')
  console.log('📋 Credenciais de acesso:')
  console.log('   Super Admin : admin@nexus.ai          / Admin@123456')
  console.log('   Agency Admin: manager@demo-agency.com / Manager@123456')
  console.log('   Client View : viewer@acmecorp.com     / Viewer@123456')
}

main()
  .catch((e) => {
    console.error('❌ Seed falhou:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
