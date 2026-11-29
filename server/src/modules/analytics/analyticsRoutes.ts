/**
 * Wordpace Analytics REST API Routes — Phase 8
 *
 * Endpoints:
 *   GET /api/v1/analytics/overview        — holistic overview across writing, typing & racing
 *   GET /api/v1/analytics/writing         — writing metrics, criteria score breakdown & trend
 *   GET /api/v1/analytics/typing          — typing performance, consistency & speed distribution
 *   GET /api/v1/analytics/multiplayer     — racing stats, podiums, win rates & rating progression
 *   GET /api/v1/analytics/keyboard        — character error heatmap & weakness analysis
 *   GET /api/v1/analytics/recommendations — actionable practice recommendations with route links
 *   GET /api/v1/analytics/history         — unified activity feed
 */

import { Router, type Request, type Response } from 'express';
import { requireAuth } from '../auth/middleware/authMiddleware.js';
import {
  getUserOverviewAnalytics,
  getWritingAnalytics,
  getTypingAnalytics,
  getMultiplayerAnalytics,
  getKeyboardWeaknessHeatmap,
  getPracticeRecommendations,
  getUnifiedSessionHistory,
  type TimeRangeFilter,
} from './analyticsService.js';

export const analyticsRouter = Router();

function parseRange(queryRange: unknown): TimeRangeFilter {
  if (queryRange === '7d' || queryRange === '30d' || queryRange === '90d' || queryRange === 'all') {
    return queryRange;
  }
  return '30d';
}

analyticsRouter.get('/overview', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.session!.userId;
    const range = parseRange(req.query.range);
    const data = await getUserOverviewAnalytics(userId, range);
    res.json(data);
  } catch (err) {
    console.error('[Analytics] /overview error:', err);
    res.status(500).json({ error: 'Failed to load overview analytics' });
  }
});

analyticsRouter.get('/writing', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.session!.userId;
    const range = parseRange(req.query.range);
    const data = await getWritingAnalytics(userId, range);
    res.json(data);
  } catch (err) {
    console.error('[Analytics] /writing error:', err);
    res.status(500).json({ error: 'Failed to load writing analytics' });
  }
});

analyticsRouter.get('/typing', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.session!.userId;
    const range = parseRange(req.query.range);
    const data = await getTypingAnalytics(userId, range);
    res.json(data);
  } catch (err) {
    console.error('[Analytics] /typing error:', err);
    res.status(500).json({ error: 'Failed to load typing analytics' });
  }
});

analyticsRouter.get('/multiplayer', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.session!.userId;
    const range = parseRange(req.query.range);
    const data = await getMultiplayerAnalytics(userId, range);
    res.json(data);
  } catch (err) {
    console.error('[Analytics] /multiplayer error:', err);
    res.status(500).json({ error: 'Failed to load multiplayer analytics' });
  }
});

analyticsRouter.get('/keyboard', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.session!.userId;
    const data = await getKeyboardWeaknessHeatmap(userId);
    res.json(data);
  } catch (err) {
    console.error('[Analytics] /keyboard error:', err);
    res.status(500).json({ error: 'Failed to load keyboard weakness heatmap' });
  }
});

analyticsRouter.get('/recommendations', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.session!.userId;
    const recommendations = await getPracticeRecommendations(userId);
    res.json({ recommendations });
  } catch (err) {
    console.error('[Analytics] /recommendations error:', err);
    res.status(500).json({ error: 'Failed to load practice recommendations' });
  }
});

analyticsRouter.get('/history', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.session!.userId;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = parseInt(req.query.offset as string) || 0;
    const result = await getUnifiedSessionHistory(userId, limit, offset);
    res.json(result);
  } catch (err) {
    console.error('[Analytics] /history error:', err);
    res.status(500).json({ error: 'Failed to load unified session history' });
  }
});
