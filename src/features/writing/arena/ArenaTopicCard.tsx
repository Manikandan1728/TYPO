import type { ArenaTopic, ArenaConfig } from './types'

interface ArenaTopicCardProps {
  topic: ArenaTopic
  config: ArenaConfig
  regenerationsLeft: number
  isRegenerating: boolean
  onRegenerate: () => void
  onStart: () => void
  onReconfigure: () => void
}

export function ArenaTopicCard({
  topic,
  config,
  regenerationsLeft,
  isRegenerating,
  onRegenerate,
  onStart,
  onReconfigure,
}: ArenaTopicCardProps) {
  const targetWpm = Math.round((config.targetWords / Math.max(1, config.durationMinutes)) * 10) / 10

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 rounded-3xl border border-subtle bg-surface p-6 sm:p-8 shadow-2xl">
      {/* Header telemetry metadata */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle pb-4">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-lime/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-lime">
            {topic.category}
          </span>
          <span className="rounded-lg border border-subtle bg-surfaceElevated px-2.5 py-1 font-mono text-[10px] uppercase text-muted">
            {topic.difficulty}
          </span>
          {topic.isAiGenerated && (
            <span className="flex items-center gap-1 rounded-lg border border-lime/30 bg-midnight px-2 py-1 font-mono text-[10px] text-lime">
              <span>✦</span> Live Gemini Prompt
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 font-mono text-xs text-muted">
          <span>Target: <strong className="text-white">{config.targetWords}w</strong></span>
          <span>Duration: <strong className="text-white">{config.durationMinutes}m</strong></span>
          <span>Cadence: <strong className="text-lime">{targetWpm} WPM</strong></span>
        </div>
      </div>

      {/* Main topic prompt */}
      <div className="flex flex-col gap-3">
        <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {topic.title}
        </h2>
        <p className="font-body text-sm leading-relaxed text-zinc-300">
          {topic.description}
        </p>
      </div>

      {/* Suggested Writing Guidance */}
      {topic.writingGuidance && topic.writingGuidance.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-subtle bg-surfaceElevated p-4">
          <span className="font-mono text-xs uppercase tracking-wider text-lime">Suggested Approach</span>
          <ul className="flex flex-col gap-1.5 pl-4">
            {topic.writingGuidance.map((guide, idx) => (
              <li key={idx} className="list-disc text-xs text-muted leading-relaxed">
                {guide}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Action controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={onReconfigure}
            className="rounded-xl border border-subtle bg-surfaceElevated px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-muted hover:text-white transition-colors"
          >
            Change Settings
          </button>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={regenerationsLeft <= 0 || isRegenerating}
            className="rounded-xl border border-subtle bg-surfaceElevated px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-muted hover:text-white disabled:opacity-40 transition-colors"
          >
            {isRegenerating ? 'Generating...' : `Regenerate (${regenerationsLeft} left)`}
          </button>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="w-full sm:w-auto rounded-xl bg-lime px-8 py-3.5 font-display text-xs font-bold uppercase tracking-wider text-midnight transition-transform hover:scale-105"
        >
          Begin Writing Sprint
        </button>
      </div>
    </div>
  )
}
