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
 * Refuses execution in production to guarantee security tokens are never leaked to logs.
 */
class DevMailSinkProvider implements EmailProvider {
  private lastResetTokens = new Map<string, string>()

  async sendPasswordResetEmail(email: string, resetToken: string): Promise<EmailDeliveryResult> {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'DevMailSinkProvider is strictly prohibited in production. A production transactional email service must be configured.',
      )
    }

    this.lastResetTokens.set(email.toLowerCase(), resetToken)

    if (process.env.NODE_ENV !== 'test') {
      console.log(`[DevMailSink] Password reset token requested for ${email}`)
    }

    return {
      success: true,
      provider: 'dev-mail-sink',
      mocked: true,
      messageId: `dev_${Date.now()}`,
    }
  }

  async sendVerificationEmail(email: string, _verificationToken: string): Promise<EmailDeliveryResult> {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'DevMailSinkProvider is strictly prohibited in production. A production transactional email service must be configured.',
      )
    }

    if (process.env.NODE_ENV !== 'test') {
      console.log(`[DevMailSink] Verification token requested for ${email}`)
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
