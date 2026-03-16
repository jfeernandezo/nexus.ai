import { PrismaClient, UserRole, AgencyPlan, Platform, OAuthStatus } from '@prisma/client'
import * as bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Create demo agency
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
  console.log('✅ Agency created:', agency.name)

  // Create super admin
  const passwordHash = await bcrypt.hash('Admin@123456', 12)
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@nexus.ai' },
    update: {},
    create: {
      agency_id: agency.id,
      email: 'admin@nexus.ai',
      name: 'Nexus Admin',
      role: UserRole.SUPER_ADMIN,
      password_hash: passwordHash,
    },
  })
  console.log('✅ Admin user created:', adminUser.email)

  // Create agency admin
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
  console.log('✅ Agency admin created:', agencyAdmin.email)

  // Create demo client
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
  console.log('✅ Client created:', client.name)

  // Create client viewer user
  await prisma.user.upsert({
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
  console.log('✅ Client viewer created')

  console.log('\n🎉 Seed completed!\n')
  console.log('📋 Demo credentials:')
  console.log('   Super Admin : admin@nexus.ai          / Admin@123456')
  console.log('   Agency Admin: manager@demo-agency.com / Manager@123456')
  console.log('   Client View : viewer@acmecorp.com     / Viewer@123456')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
