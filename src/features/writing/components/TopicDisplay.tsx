import type { EssayTopic } from '../types/writing.types'
import { CATEGORY_LABELS, DIFFICULTY_LABELS } from '../types/writing.types'

interface TopicDisplayProps {
  topic: EssayTopic
  onRegenerate?: () => void
  onOpenSelector?: () => void
  compact?: boolean
}

export function TopicDisplay({
  topic,
  onRegenerate,
  onOpenSelector,
  compact = false,
}: TopicDisplayProps) {
  return (
    <div className="rounded-lg border border-subtle bg-surface p-5 transition-all">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle pb-3">
        <div className="flex items-center gap-2">
          <span className="rounded bg-surface-elevated px-2 py-0.5 font-mono text-[11px] font-medium tracking-wide text-lime">
            {CATEGORY_LABELS[topic.category] || topic.category}
          </span>
          <span className="rounded border border-subtle px-2 py-0.5 font-mono text-[11px] text-muted capitalize">
            {DIFFICULTY_LABELS[topic.difficulty] || topic.difficulty}
          </span>
          {topic.isCustom && (
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-mono text-muted">
              Custom Topic
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              className="inline-flex items-center gap-1.5 rounded border border-subtle px-2.5 py-1 text-xs text-muted transition-colors hover:border-muted hover:text-white"
              title="Get a different topic in this category"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
              <span>Regenerate</span>
            </button>
          )}
          {onOpenSelector && (
            <button
              type="button"
              onClick={onOpenSelector}
              className="inline-flex items-center gap-1.5 rounded border border-subtle px-2.5 py-1 text-xs text-muted transition-colors hover:border-muted hover:text-white"
            >
              <span>Browse All Topics</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-3">
        <h2 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
          {topic.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {topic.description}
        </p>

        {!compact && topic.writingGuidance && topic.writingGuidance.length > 0 && (
          <div className="mt-4 rounded-md border border-subtle bg-surface-elevated/40 p-3">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
              Writing Prompts & Suggestions:
            </span>
            <ul className="mt-1.5 list-inside list-disc space-y-1 text-xs leading-relaxed text-muted">
              {topic.writingGuidance.map((guidance, idx) => (
                <li key={idx}>{guidance}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
