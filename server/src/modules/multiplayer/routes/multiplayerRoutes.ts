import { Router, type Request, type Response } from 'express'
import { db } from '../../../db/databaseStore.js'
import { requireAuth } from '../../auth/middleware/authMiddleware.js'

export const multiplayerRouter = Router()

// All routes require authenticated user session
multiplayerRouter.use(requireAuth)

/**
 * Handler for GET /api/v1/multiplayer/history (and alias /api/v1/multiplayer/races/history)
 * Returns paginated multiplayer race history for the authenticated user.
 */
async function handleGetMultiplayerHistory(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string, 10) || 10))
  const offset = Math.max(0, parseInt(req.query.offset as string, 10) || 0)

  try {
    const result = await db.getMultiplayerRaceHistory(userId, { limit, offset })
    res.json({
      success: true,
      data: result.items,
      pagination: {
        total: result.total,
        limit,
        offset,
        hasMore: offset + limit < result.total,
      },
    })
  } catch (err) {
    console.error('[MultiplayerRouter] Failed to fetch race history:', err)
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve race history',
    })
  }
}

/**
 * GET /api/v1/multiplayer/history and GET /api/v1/multiplayer/races/history
 */
multiplayerRouter.get('/history', handleGetMultiplayerHistory)
multiplayerRouter.get('/races/history', handleGetMultiplayerHistory)

/**
 * GET /api/v1/multiplayer/history/:raceId
 * Returns full race details including participant roster and rankings.
 */
multiplayerRouter.get('/history/:raceId', async (req: Request, res: Response): Promise<void> => {
  const { raceId } = req.params

  try {
    const result = await db.getMultiplayerRaceDetail(raceId)
    if (!result) {
      res.status(404).json({
        success: false,
        error: 'Race result not found',
      })
      return
    }

    res.json({
      success: true,
      data: result,
    })
  } catch (err) {
    console.error('[MultiplayerRouter] Failed to fetch race details:', err)
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve race details',
    })
  }
})
