import type { OpponentDifficulty } from '../../racing/types/race.types'
import type { TypingMode, TypingSessionConfig } from '../types/typing.types'

interface ModeSelectorProps {
  readonly config: TypingSessionConfig
  readonly disabled?: boolean
  readonly onChangeConfig: (partial: Partial<TypingSessionConfig>) => void
}

const MODES: { id: TypingMode; label: string }[] = [
  { id: 'race', label: 'Race' },
  { id: 'time', label: 'Time' },
  { id: 'words', label: 'Words' },
  { id: 'quote', label: 'Quote' },
  { id: 'custom', label: 'Custom' },
]

const TIME_PRESETS = [15, 30, 60, 120]
const WORD_PRESETS = [25, 50, 100]
const DIFFICULTIES: { id: OpponentDifficulty; label: string }[] = [
  { id: 'rookie', label: 'Rookie' },
  { id: 'amateur', label: 'Amateur' },
  { id: 'pro', label: 'Pro' },
  { id: 'elite', label: 'Elite' },
  { id: 'expert', label: 'Expert' },
]

export function ModeSelector({
  config,
  disabled = false,
  onChangeConfig,
}: ModeSelectorProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-subtle bg-surface/80 p-2.5 backdrop-blur-md">
      {/* Primary Mode Tabs */}
      <div className="flex items-center gap-1 rounded-lg bg-midnight/80 p-1 border border-subtle">
        {MODES.map((m) => {
          const isActive = config.mode === m.id
          return (
            <button
              key={m.id}
              type="button"
              disabled={disabled}
              onClick={() => onChangeConfig({ mode: m.id })}
              className={`rounded-md px-3 py-1 font-display text-xs font-semibold uppercase tracking-wider transition-all ${
                isActive
                  ? 'bg-lime text-midnight shadow-sm font-bold'
                  : 'text-muted hover:text-white disabled:opacity-50'
              }`}
            >
              {m.label}
            </button>
          )
        })}
      </div>

      {/* Mode-Specific Sub-Options */}
      <div className="flex items-center gap-2">
        {config.mode === 'race' && (
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-display text-[11px] uppercase tracking-wider text-muted">
              Tier:
            </span>
            <div className="flex items-center gap-1">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeConfig({ difficulty: d.id })}
                  className={`rounded px-2 py-0.5 font-mono text-[11px] transition-colors ${
                    config.difficulty === d.id
                      ? 'bg-white/20 text-white font-bold border border-white/30'
                      : 'text-muted hover:text-white disabled:opacity-50'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {config.mode === 'time' && (
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-display text-[11px] uppercase tracking-wider text-muted">
              Seconds:
            </span>
            <div className="flex items-center gap-1">
              {TIME_PRESETS.map((t) => (
                <button
                  key={t}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeConfig({ timeLimitSeconds: t })}
                  className={`rounded px-2 py-0.5 font-mono text-[11px] transition-colors ${
                    config.timeLimitSeconds === t
                      ? 'bg-lime/20 text-lime font-bold border border-lime/30'
                      : 'text-muted hover:text-white disabled:opacity-50'
                  }`}
                >
                  {t}s
                </button>
              ))}
            </div>
          </div>
        )}

        {config.mode === 'words' && (
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-display text-[11px] uppercase tracking-wider text-muted">
              Words:
            </span>
            <div className="flex items-center gap-1">
              {WORD_PRESETS.map((w) => (
                <button
                  key={w}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeConfig({ wordLimitCount: w })}
                  className={`rounded px-2 py-0.5 font-mono text-[11px] transition-colors ${
                    config.wordLimitCount === w
                      ? 'bg-lime/20 text-lime font-bold border border-lime/30'
                      : 'text-muted hover:text-white disabled:opacity-50'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
        )}

        {config.mode === 'custom' && (
          <span className="font-display text-[11px] text-muted">
            Paste custom text in setup dialog
          </span>
        )}
      </div>
    </div>
  )
}
