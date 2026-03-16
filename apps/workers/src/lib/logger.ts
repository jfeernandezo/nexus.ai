export class Logger {
  constructor(private readonly context: string) {}

  private format(level: string, message: string): string {
    const ts = new Date().toISOString()
    return `[${ts}] [${level.toUpperCase()}] [${this.context}] ${message}`
  }

  info(message: string): void {
    console.log(this.format('info', message))
  }

  warn(message: string): void {
    console.warn(this.format('warn', message))
  }

  error(message: string, error?: unknown): void {
    console.error(this.format('error', message))
    if (error) console.error(error)
  }

  debug(message: string): void {
    if (process.env.LOG_LEVEL === 'debug') {
      console.debug(this.format('debug', message))
    }
  }
}
