import { BarChart3, Bot, FileText } from 'lucide-react'

const benefits = [
  {
    icon: BarChart3,
    title: 'Dashboards em tempo real',
    description: 'Google Ads, Meta Ads e TikTok Ads em um painel unificado',
  },
  {
    icon: Bot,
    title: 'Análise com IA',
    description: 'Insights automáticos e recomendações acionáveis com Claude',
  },
  {
    icon: FileText,
    title: 'Relatórios white-label',
    description: 'PDFs profissionais com a identidade visual da sua agência',
  },
]

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* ── Lado esquerdo: branding ── */}
      <div className="hidden lg:flex flex-col justify-between bg-primary p-10 text-primary-foreground">
        <div>
          <span className="text-2xl font-bold tracking-tight">Nexus</span>
        </div>

        <div className="space-y-8">
          <div>
            <h1 className="text-4xl font-bold leading-tight tracking-tight">
              Relatórios de mídia paga{' '}
              <span className="text-primary-foreground/70">sem complicação</span>
            </h1>
            <p className="mt-4 text-lg text-primary-foreground/70">
              Conecte suas contas de anúncios em minutos e tenha dashboards, relatórios e análises de IA prontos para impressionar seus clientes.
            </p>
          </div>

          <div className="space-y-4">
            {benefits.map(({ icon: Icon, title, description }) => (
              <div key={title} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="text-sm text-primary-foreground/60">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-sm text-primary-foreground/40">
          © {new Date().getFullYear()} Nexus. Todos os direitos reservados.
        </p>
      </div>

      {/* ── Lado direito: formulário ── */}
      <div className="flex items-center justify-center p-6 lg:p-10">
        <div className="w-full max-w-md">
          {/* Logo mobile */}
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <span className="text-2xl font-bold text-primary">Nexus</span>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
