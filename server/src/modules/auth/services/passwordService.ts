import { hash, verify, type Options } from '@node-rs/argon2'

// Argon2id configuration complying with OWASP recommendations
const ARGON2_OPTIONS: Options = {
  memoryCost: 19456, // 19 MiB
  timeCost: 2,
  outputLen: 32,
  parallelism: 1,
}

export const passwordService = {
  /**
   * Hashes a plaintext password using Argon2id.
   */
  async hashPassword(password: string): Promise<string> {
    return hash(password, ARGON2_OPTIONS)
  },

  /**
   * Verifies a plaintext password against an Argon2id hash.
   */
  async verifyPassword(password: string, passwordHash: string): Promise<boolean> {
    try {
      return await verify(passwordHash, password, ARGON2_OPTIONS)
    } catch {
      return false
    }
  },

  /**
   * Validates password strength policy.
   * - Minimum 15 characters
   * - Maximum 128 characters
   * - Allows long passphrases and paste
   */
  validatePasswordPolicy(password: string): { valid: boolean; reason?: string } {
    if (!password || typeof password !== 'string') {
      return { valid: false, reason: 'Password is required' }
    }
    if (password.length < 15) {
      return {
        valid: false,
        reason: 'Password must be at least 15 characters long for maximum security',
      }
    }
    if (password.length > 128) {
      return {
        valid: false,
        reason: 'Password must not exceed 128 characters',
      }
    }
    return { valid: true }
  },
}
