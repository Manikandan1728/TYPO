import { Router, type Request, type Response } from 'express'
import { db } from '../../../db/databaseStore.js'
import { requireAuth } from '../../auth/middleware/authMiddleware.js'
import { updateProfileSchema, updatePreferencesSchema } from '../../auth/schemas/auth.schema.js'

export const profileRouter = Router()

// GET /api/v1/profile/me
profileRouter.get('/me', requireAuth, async (req: Request, res: Response) => {
  try {
    const profile = await db.findProfileByUserId(req.user!.id)
    const preferences = await db.getPreferences(req.user!.id)
    res.json({ profile, preferences })
  } catch (error) {
    console.error('Get profile error:', error)
    res.status(500).json({ error: 'Failed to retrieve profile.' })
  }
})

// PATCH /api/v1/profile/me
profileRouter.patch('/me', requireAuth, async (req: Request, res: Response) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile data', details: parsed.error.format() })
      return
    }

    const updated = await db.updateProfile(req.user!.id, parsed.data)
    res.json({ profile: updated })
  } catch (error) {
    console.error('Update profile error:', error)
    res.status(500).json({ error: 'Failed to update profile.' })
  }
})

// PATCH /api/v1/profile/preferences
profileRouter.patch('/preferences', requireAuth, async (req: Request, res: Response) => {
  try {
    const parsed = updatePreferencesSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid preferences data', details: parsed.error.format() })
      return
    }

    const updated = await db.updatePreferences(req.user!.id, parsed.data)
    res.json({ preferences: updated })
  } catch (error) {
    console.error('Update preferences error:', error)
    res.status(500).json({ error: 'Failed to update preferences.' })
  }
})

// GET /api/v1/profile/search?q=...
profileRouter.get('/search', requireAuth, async (req: Request, res: Response) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : ''
    const results = await db.searchProfiles(q, req.user!.id)
    res.json({
      players: results.map((p) => ({
        id: p.id,
        userId: p.userId,
        username: p.username,
        displayName: p.displayName,
        avatar: p.avatar,
        bio: p.bio,
      })),
    })
  } catch (error) {
    console.error('Search players error:', error)
    res.status(500).json({ error: 'Failed to search players.' })
  }
})

// GET /api/v1/profile/:username
profileRouter.get('/:username', requireAuth, async (req: Request, res: Response) => {
  try {
    const { username } = req.params
    const match = await db.findUserByUsername(username)
    if (!match) {
      res.status(404).json({ error: 'Player profile not found.' })
      return
    }

    // Check privacy & blocking
    const isBlocked = await db.isBlocked(req.user!.id, match.user.id)
    const isBlockedByTarget = await db.isBlocked(match.user.id, req.user!.id)

    if (isBlocked || isBlockedByTarget) {
      res.status(404).json({ error: 'Player profile not found.' })
      return
    }

    const { profile } = match
    res.json({
      profile: {
        userId: profile.userId,
        username: profile.username,
        displayName: profile.displayName,
        avatar: profile.avatar,
        bio: profile.bio,
        visibility: profile.visibility,
        createdAt: profile.createdAt,
      },
    })
  } catch (error) {
    console.error('Get public profile error:', error)
    res.status(500).json({ error: 'Failed to retrieve profile.' })
  }
})
