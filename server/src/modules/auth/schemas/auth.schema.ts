import { z } from 'zod'

export const registerSchema = z.object({
  email: z.string().trim().email('Invalid email address format'),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(20, 'Username must not exceed 20 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain alphanumeric characters and underscores'),
  displayName: z.string().trim().min(1, 'Display name is required').max(50, 'Display name too long'),
  password: z
    .string()
    .min(15, 'Password must be at least 15 characters long for security')
    .max(128, 'Password must not exceed 128 characters'),
})

export const loginSchema = z.object({
  login: z.string().trim().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(15, 'New password must be at least 15 characters long')
    .max(128, 'Password must not exceed 128 characters'),
})

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address format'),
})

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Invalid or expired reset token'),
  newPassword: z
    .string()
    .min(15, 'New password must be at least 15 characters long')
    .max(128, 'Password must not exceed 128 characters'),
})

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(50).optional(),
  avatar: z.string().trim().min(1).max(100).optional(),
  bio: z.string().trim().max(300).optional(),
  visibility: z.enum(['PUBLIC', 'FRIENDS_ONLY', 'PRIVATE']).optional(),
})

export const updatePreferencesSchema = z.object({
  writingPreferences: z.record(z.unknown()).optional(),
  typingPreferences: z.record(z.unknown()).optional(),
  graphicsPreferences: z.record(z.unknown()).optional(),
  audioPreferences: z.record(z.unknown()).optional(),
  accessibilityPreferences: z.record(z.unknown()).optional(),
})
