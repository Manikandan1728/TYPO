import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { db } from '../../../db/databaseStore.js'
import { requireAuth } from '../../auth/middleware/authMiddleware.js'

export const socialRouter = Router()

const friendRequestSchema = z.object({
  targetUserId: z.string().min(1, 'Target user ID is required'),
})

const respondRequestSchema = z.object({
  action: z.enum(['accept', 'decline']),
})

const blockUserSchema = z.object({
  targetUserId: z.string().min(1, 'Target user ID is required'),
})

// POST /api/v1/social/requests (Send Friend Request)
socialRouter.post('/requests', requireAuth, async (req: Request, res: Response) => {
  try {
    const parsed = friendRequestSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.format() })
      return
    }

    const { targetUserId } = parsed.data
    const request = await db.sendFriendRequest(req.user!.id, targetUserId)
    res.status(201).json({ request })
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to send friend request.' })
  }
})

// POST /api/v1/social/requests/:id/respond (Accept or Decline)
socialRouter.post('/requests/:id/respond', requireAuth, async (req: Request, res: Response) => {
  try {
    const parsed = respondRequestSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.format() })
      return
    }

    const request = await db.respondFriendRequest(req.params.id, req.user!.id, parsed.data.action)
    res.json({ request, message: `Friend request ${parsed.data.action}ed.` })
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to respond to friend request.' })
  }
})

// DELETE /api/v1/social/requests/:id (Cancel Outgoing Request)
socialRouter.delete('/requests/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const success = await db.cancelOutgoingRequest(req.params.id, req.user!.id)
    if (!success) {
      res.status(404).json({ error: 'Friend request not found or cannot be cancelled.' })
      return
    }
    res.json({ message: 'Friend request cancelled.' })
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to cancel friend request.' })
  }
})

// GET /api/v1/social/requests/incoming
socialRouter.get('/requests/incoming', requireAuth, async (req: Request, res: Response) => {
  try {
    const incoming = await db.listIncomingFriendRequests(req.user!.id)
    res.json({ requests: incoming })
  } catch (error) {
    console.error('List incoming requests error:', error)
    res.status(500).json({ error: 'Failed to list incoming friend requests.' })
  }
})

// GET /api/v1/social/requests/outgoing
socialRouter.get('/requests/outgoing', requireAuth, async (req: Request, res: Response) => {
  try {
    const outgoing = await db.listOutgoingFriendRequests(req.user!.id)
    res.json({ requests: outgoing })
  } catch (error) {
    console.error('List outgoing requests error:', error)
    res.status(500).json({ error: 'Failed to list outgoing friend requests.' })
  }
})

// GET /api/v1/social/friends
socialRouter.get('/friends', requireAuth, async (req: Request, res: Response) => {
  try {
    const friends = await db.listFriends(req.user!.id)
    res.json({ friends })
  } catch (error) {
    console.error('List friends error:', error)
    res.status(500).json({ error: 'Failed to list friends.' })
  }
})

// DELETE /api/v1/social/friends/:userId
socialRouter.delete('/friends/:userId', requireAuth, async (req: Request, res: Response) => {
  try {
    const success = await db.removeFriend(req.user!.id, req.params.userId)
    if (!success) {
      res.status(404).json({ error: 'Friendship not found.' })
      return
    }
    res.json({ message: 'Friend removed successfully.' })
  } catch (error) {
    console.error('Remove friend error:', error)
    res.status(500).json({ error: 'Failed to remove friend.' })
  }
})

// POST /api/v1/social/block
socialRouter.post('/block', requireAuth, async (req: Request, res: Response) => {
  try {
    const parsed = blockUserSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.format() })
      return
    }

    const block = await db.blockUser(req.user!.id, parsed.data.targetUserId)
    res.json({ block, message: 'User blocked.' })
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to block user.' })
  }
})

// DELETE /api/v1/social/block/:userId
socialRouter.delete('/block/:userId', requireAuth, async (req: Request, res: Response) => {
  try {
    const success = await db.unblockUser(req.user!.id, req.params.userId)
    if (!success) {
      res.status(404).json({ error: 'User is not blocked.' })
      return
    }
    res.json({ message: 'User unblocked.' })
  } catch (error) {
    console.error('Unblock user error:', error)
    res.status(500).json({ error: 'Failed to unblock user.' })
  }
})

// GET /api/v1/social/blocked
socialRouter.get('/blocked', requireAuth, async (req: Request, res: Response) => {
  try {
    const blocked = await db.listBlockedUsers(req.user!.id)
    res.json({ blocked })
  } catch (error) {
    console.error('List blocked users error:', error)
    res.status(500).json({ error: 'Failed to list blocked users.' })
  }
})
