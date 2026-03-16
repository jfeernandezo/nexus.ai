import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto'

@Injectable()
export class EncryptionService {
  private readonly logger = new Logger(EncryptionService.name)
  private readonly algorithm = 'aes-256-gcm'
  private readonly key: Buffer

  constructor(private readonly config: ConfigService) {
    const hexKey = config.get<string>('ENCRYPTION_KEY', '')
    if (hexKey && hexKey.length >= 64) {
      this.key = Buffer.from(hexKey.slice(0, 64), 'hex')
    } else {
      // Insecure dev fallback — warn loudly
      this.logger.warn(
        'ENCRYPTION_KEY not set or too short — using insecure dev key. Set ENCRYPTION_KEY=<64 hex chars> in production.',
      )
      this.key = Buffer.alloc(32, 'nexus-dev-insecure-key-padded!!!')
    }
  }

  /**
   * Encrypts plaintext with AES-256-GCM.
   * Output format: <iv_hex>:<auth_tag_hex>:<ciphertext_hex>
   */
  encrypt(plaintext: string): string {
    const iv = randomBytes(12) // 96-bit IV recommended for GCM
    const cipher = createCipheriv(this.algorithm, this.key, iv)
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
    const tag = cipher.getAuthTag() // 16 bytes
    return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`
  }

  /**
   * Decrypts AES-256-GCM ciphertext produced by encrypt().
   */
  decrypt(encryptedData: string): string {
    const parts = encryptedData.split(':')
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted data format — expected iv:tag:ciphertext')
    }
    const [ivHex, tagHex, ciphertextHex] = parts
    const iv = Buffer.from(ivHex, 'hex')
    const tag = Buffer.from(tagHex, 'hex')
    const ciphertext = Buffer.from(ciphertextHex, 'hex')
    const decipher = createDecipheriv(this.algorithm, this.key, iv)
    decipher.setAuthTag(tag)
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8')
  }

  /**
   * Returns true if the string looks like it was produced by encrypt().
   * Useful to avoid double-encrypting existing values.
   */
  isEncrypted(value: string): boolean {
    const parts = value.split(':')
    return parts.length === 3 && parts[0].length === 24 && parts[1].length === 32
  }
}
