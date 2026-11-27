export interface EmailDeliveryResult {
  success: boolean
  provider: string
  mocked: boolean
  messageId?: string
  error?: string
}

export interface EmailProvider {
  sendPasswordResetEmail(email: string, resetToken: string): Promise<EmailDeliveryResult>
  sendVerificationEmail(email: string, verificationToken: string): Promise<EmailDeliveryResult>
}

/**
 * Development & Test Mail Sink Provider.
 * Safely sinks emails during local development and testing without claiming real delivery.
 */
class DevMailSinkProvider implements EmailProvider {
  private lastResetTokens = new Map<string, string>()

  async sendPasswordResetEmail(email: string, resetToken: string): Promise<EmailDeliveryResult> {
    this.lastResetTokens.set(email.toLowerCase(), resetToken)

    if (process.env.NODE_ENV !== 'test') {
      console.log(`[DevMailSink] Password reset token for ${email}: ${resetToken}`)
    }

    return {
      success: true,
      provider: 'dev-mail-sink',
      mocked: true,
      messageId: `dev_${Date.now()}`,
    }
  }

  async sendVerificationEmail(email: string, verificationToken: string): Promise<EmailDeliveryResult> {
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[DevMailSink] Verification token for ${email}: ${verificationToken}`)
    }

    return {
      success: true,
      provider: 'dev-mail-sink',
      mocked: true,
      messageId: `dev_verif_${Date.now()}`,
    }
  }

  getLastResetToken(email: string): string | undefined {
    return this.lastResetTokens.get(email.toLowerCase())
  }
}

export const emailProvider = new DevMailSinkProvider()
