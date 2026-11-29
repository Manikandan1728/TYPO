/**
 * Wordpace Practice Recommendation Cards (Phase 8)
 *
 * Evidence-based practice recommendations linking directly to relevant game modes.
 */

import { Link } from 'react-router-dom';
import type { PracticeRecommendation } from '../types/analytics.js';

interface RecommendationCardsProps {
  recommendations: PracticeRecommendation[];
}

export function RecommendationCards({ recommendations }: RecommendationCardsProps) {
  if (!recommendations || recommendations.length === 0) {
    return (
      <div className="bg-surface border border-subtle rounded-xl p-8 text-center">
        <div className="text-sm text-muted">No custom recommendations at this time.</div>
        <div className="text-xs text-muted/60 mt-1">Keep practicing across studio, solo, and multiplayer to unlock personalized insights.</div>
      </div>
    );
  }

  const getPriorityBadge = (priority: PracticeRecommendation['priority']) => {
    switch (priority) {
      case 'high':
        return <span className="px-2 py-0.5 text-xs font-mono font-bold rounded bg-rose-950/80 border border-rose-500/50 text-rose-300">High Priority</span>;
      case 'medium':
        return <span className="px-2 py-0.5 text-xs font-mono font-bold rounded bg-amber-950/80 border border-amber-500/50 text-amber-300">Recommended</span>;
      case 'low':
      default:
        return <span className="px-2 py-0.5 text-xs font-mono font-bold rounded bg-surfaceElevated border border-borderMuted text-muted">Challenge</span>;
    }
  };

  const getCategoryIcon = (category: PracticeRecommendation['category']) => {
    switch (category) {
      case 'accuracy':
        return '🎯';
      case 'keys':
        return '⌨️';
      case 'writing':
        return '✍️';
      case 'ranked':
        return '🏆';
      case 'speed':
      default:
        return '⚡';
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {recommendations.map((rec) => (
        <div
          key={rec.id}
          className="bg-surface border border-subtle hover:border-lime/40 rounded-xl p-5 flex flex-col justify-between transition-all group"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-lg">{getCategoryIcon(rec.category)}</span>
                <span className="text-xs text-muted font-mono uppercase tracking-wider">{rec.category}</span>
              </div>
              {getPriorityBadge(rec.priority)}
            </div>

            <h4 className="text-base font-display font-semibold text-white group-hover:text-lime transition-colors">
              {rec.title}
            </h4>
            <p className="text-xs text-muted mt-2 leading-relaxed">
              {rec.description}
            </p>
          </div>

          <div className="mt-5 pt-3 border-t border-subtle">
            <Link
              to={rec.actionRoute}
              className="inline-flex items-center justify-center w-full px-4 py-2 text-xs font-mono font-bold uppercase rounded-lg bg-surfaceElevated hover:bg-lime hover:text-midnight border border-borderMuted hover:border-lime text-white transition-all shadow-sm"
            >
              {rec.actionText} →
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
