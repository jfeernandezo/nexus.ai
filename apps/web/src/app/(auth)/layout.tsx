import Image from 'next/image'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left: form */}
      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-sm">{children}</div>
      </div>

      {/* Right: decorative panel */}
      <div className="hidden lg:flex flex-col items-center justify-center bg-primary p-12 text-primary-foreground">
        <div className="space-y-4 text-center max-w-md">
          <div className="text-4xl font-bold tracking-tight">Nexus</div>
          <p className="text-lg text-primary-foreground/80">
            Plataforma completa de relatórios para agências de mídia paga.
            Google Ads, Meta Ads e TikTok Ads em um só lugar.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-8 text-sm">
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-2xl font-bold">3x</div>
              <div className="text-primary-foreground/70">plataformas integradas</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-2xl font-bold">IA</div>
              <div className="text-primary-foreground/70">análise automática</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-2xl font-bold">PDF</div>
              <div className="text-primary-foreground/70">relatórios white-label</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
