/**
 * Wordpace Competitive REST API Routes — Phase 8
 *
 * Endpoints:
 *   GET /api/v1/competitive/profile      — player's current rating, division, stats & streak
 *   GET /api/v1/competitive/history      — player's historical rating transitions
 *   GET /api/v1/competitive/leaderboard  — global, speed, victory, or friends leaderboards
 */

import { Router, type Request, type Response } from 'express';
import { requireAuth } from '../auth/middleware/authMiddleware.js';
import {
  getOrCreateCompetitiveProfile,
  getUserRatingHistory,
  getRatingLeaderboard,
  getSpeedLeaderboard,
  getVictoriesLeaderboard,
  getFriendsLeaderboard,
} from './competitiveService.js';

export const competitiveRouter = Router();

// Current user profile
competitiveRouter.get('/profile', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.session!.userId;
    const profile = await getOrCreateCompetitiveProfile(userId);
    res.json({ profile });
  } catch (err) {
    console.error('[Competitive] /profile error:', err);
    res.status(500).json({ error: 'Failed to load competitive profile' });
  }
});

// Current user rating history
competitiveRouter.get('/history', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.session!.userId;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = parseInt(req.query.offset as string) || 0;
    const result = await getUserRatingHistory(userId, limit, offset);
    res.json(result);
  } catch (err) {
    console.error('[Competitive] /history error:', err);
    res.status(500).json({ error: 'Failed to load rating history' });
  }
});

// Leaderboards: rating, speed, victories, friends
competitiveRouter.get('/leaderboard', async (req: Request, res: Response) => {
  try {
    const type = (req.query.type as string) || 'rating';
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;

    if (type === 'speed') {
      const data = await getSpeedLeaderboard(limit, offset);
      return res.json(data);
    }

    if (type === 'victories') {
      const data = await getVictoriesLeaderboard(limit, offset);
      return res.json(data);
    }

    if (type === 'friends') {
      // Friends leaderboard requires authentication
      const userId = req.session?.userId;
      if (!userId) {
        return res.status(401).json({ error: 'Authentication required for friends leaderboard' });
      }
      const data = await getFriendsLeaderboard(userId, limit, offset);
      return res.json(data);
    }

    // Default: rating leaderboard
    const data = await getRatingLeaderboard(limit, offset);
    return res.json(data);
  } catch (err) {
    console.error('[Competitive] /leaderboard error:', err);
    res.status(500).json({ error: 'Failed to load leaderboard' });
  }
});
