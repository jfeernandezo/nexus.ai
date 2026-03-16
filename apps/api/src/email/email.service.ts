import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as nodemailer from 'nodemailer'
import type Mail from 'nodemailer/lib/mailer'

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name)
  private transporter: Mail

  constructor(private readonly config: ConfigService) {
    const host = config.get<string>('SMTP_HOST', 'localhost')
    const port = config.get<number>('SMTP_PORT', 1025)
    const user = config.get<string>('SMTP_USER')
    const pass = config.get<string>('SMTP_PASS')

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user && pass ? { user, pass } : undefined,
      tls: { rejectUnauthorized: false }, // allow MailHog in dev
    })
  }

  private get from() {
    return this.config.get<string>('EMAIL_FROM', 'noreply@nexus.ai')
  }

  private get appUrl() {
    return this.config.get<string>('API_URL', 'http://localhost:3001')
  }

  private get webUrl() {
    return this.config.get<string>('WEB_URL', 'http://localhost:3000')
  }

  // ─── Email: Verificação de conta ────────────────────────────
  async sendVerificationEmail(to: string, name: string, token: string): Promise<void> {
    const link = `${this.webUrl}/verify-email/${token}`
    await this.send(to, 'Confirme seu email — Nexus', this.verificationTemplate(name, link))
  }

  // ─── Email: Reset de senha ────────────────────────────────────
  async sendPasswordResetEmail(to: string, name: string, token: string): Promise<void> {
    const link = `${this.webUrl}/reset-password/${token}`
    await this.send(to, 'Redefinição de senha — Nexus', this.passwordResetTemplate(name, link))
  }

  // ─── Email: Convite de usuário ────────────────────────────────
  async sendInviteEmail(
    to: string,
    inviterName: string,
    agencyName: string,
    token: string,
  ): Promise<void> {
    const link = `${this.webUrl}/signup?invite=${token}`
    await this.send(
      to,
      `${inviterName} te convidou para o Nexus`,
      this.inviteTemplate(inviterName, agencyName, link),
    )
  }

  private async send(to: string, subject: string, html: string): Promise<void> {
    try {
      const info = await this.transporter.sendMail({ from: this.from, to, subject, html })
      this.logger.log(`Email sent to ${to}: ${info.messageId}`)
    } catch (err) {
      this.logger.error(`Failed to send email to ${to}`, err)
      // Não propaga — email nunca deve derrubar o fluxo principal
    }
  }

  // ─── Templates ────────────────────────────────────────────────
  private layout(content: string): string {
    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Nexus</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:system-ui,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 0;">
    <tr><td align="center">
      <table width="520" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.1);">
        <tr>
          <td style="background:#6366f1;padding:28px 40px;">
            <span style="color:#fff;font-size:22px;font-weight:700;letter-spacing:-0.5px;">Nexus</span>
          </td>
        </tr>
        <tr><td style="padding:36px 40px;">
          ${content}
        </td></tr>
        <tr>
          <td style="padding:20px 40px;background:#f9f9fb;border-top:1px solid #e5e7eb;">
            <p style="margin:0;font-size:12px;color:#9ca3af;">
              Você recebeu este email porque uma ação foi realizada na plataforma Nexus.<br/>
              Se não foi você, ignore esta mensagem.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
  }

  private btnHtml(link: string, text: string): string {
    return `<a href="${link}" style="display:inline-block;margin:24px 0 8px;padding:12px 28px;background:#6366f1;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;font-size:15px;">${text}</a>
    <br/><p style="font-size:12px;color:#9ca3af;margin:4px 0 0;">Ou cole no navegador: <a href="${link}" style="color:#6366f1;">${link}</a></p>`
  }

  private verificationTemplate(name: string, link: string): string {
    return this.layout(`
      <h2 style="margin:0 0 8px;font-size:22px;color:#111827;">Olá, ${name}!</h2>
      <p style="color:#4b5563;line-height:1.6;">Bem-vindo ao Nexus! Confirme seu endereço de email para ativar sua conta.</p>
      ${this.btnHtml(link, 'Confirmar email')}
      <p style="color:#9ca3af;font-size:13px;margin-top:24px;">Este link expira em <strong>24 horas</strong>.</p>
    `)
  }

  private passwordResetTemplate(name: string, link: string): string {
    return this.layout(`
      <h2 style="margin:0 0 8px;font-size:22px;color:#111827;">Redefinição de senha</h2>
      <p style="color:#4b5563;line-height:1.6;">Olá, ${name}. Recebemos uma solicitação para redefinir a senha da sua conta Nexus.</p>
      ${this.btnHtml(link, 'Redefinir senha')}
      <p style="color:#9ca3af;font-size:13px;margin-top:24px;">Este link expira em <strong>2 horas</strong>. Se não foi você, ignore este email.</p>
    `)
  }

  private inviteTemplate(inviterName: string, agencyName: string, link: string): string {
    return this.layout(`
      <h2 style="margin:0 0 8px;font-size:22px;color:#111827;">Você foi convidado!</h2>
      <p style="color:#4b5563;line-height:1.6;"><strong>${inviterName}</strong> te convidou para fazer parte da equipe <strong>${agencyName}</strong> no Nexus.</p>
      ${this.btnHtml(link, 'Aceitar convite')}
      <p style="color:#9ca3af;font-size:13px;margin-top:24px;">Este convite expira em <strong>2 horas</strong>.</p>
    `)
  }
}
