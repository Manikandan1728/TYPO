import { useState } from 'react'
import type {
  SessionConfig,
  WritingCategory,
  WritingDifficulty,
  DurationOption,
  EssayTopic,
} from '../types/writing.types'
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  DEFAULT_WORD_TARGETS,
} from '../types/writing.types'
import { TopicDisplay } from './TopicDisplay'
import { TopicSelectorModal } from './TopicSelector'

interface SessionSetupProps {
  config: SessionConfig
  topic: EssayTopic | null
  onUpdateConfig: (updates: Partial<SessionConfig>) => void
  onRegenerateTopic: () => void
  onSelectTopic: (topic: EssayTopic) => void
  onStartWriting: () => void
}

const DURATION_OPTIONS: { value: DurationOption; label: string }[] = [
  { value: '5m', label: '5 Mins' },
  { value: '10m', label: '10 Mins' },
  { value: '15m', label: '15 Mins' },
  { value: '20m', label: '20 Mins' },
  { value: '30m', label: '30 Mins' },
  { value: '45m', label: '45 Mins' },
  { value: 'custom', label: 'Custom' },
  { value: 'untimed', label: 'Untimed' },
]

export function SessionSetup({
  config,
  topic,
  onUpdateConfig,
  onRegenerateTopic,
  onSelectTopic,
  onStartWriting,
}: SessionSetupProps) {
  const [selectorOpen, setSelectorOpen] = useState(false)

  const handleDifficultyChange = (diff: WritingDifficulty) => {
    onUpdateConfig({
      difficulty: diff,
      wordTarget: DEFAULT_WORD_TARGETS[diff],
    })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 animate-fade-in">
      {/* Configuration Header */}
      <div>
        <span className="font-mono text-xs uppercase tracking-widest text-lime">
          Intelligent Writing Studio
        </span>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Configure Your Writing Session
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Select an essay discipline, choose your target depth and timeframe, then compose
          freely with real-time fluency metrics.
        </p>
      </div>

      {/* Grid: Settings & Current Topic */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Configuration Controls (7 cols) */}
        <div className="space-y-6 lg:col-span-7">
          {/* Category selection */}
          <div className="rounded-lg border border-subtle bg-surface p-5">
            <label className="font-display text-sm font-semibold text-white">
              1. Writing Category
            </label>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(Object.keys(CATEGORY_LABELS) as WritingCategory[]).map((cat) => {
                const isSelected = config.category === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onUpdateConfig({ category: cat })}
                    className={`rounded-md border p-2.5 text-left text-xs transition-all ${
                      isSelected
                        ? 'border-lime bg-lime/10 text-white font-semibold'
                        : 'border-subtle bg-surface-elevated/40 text-muted hover:border-white/20 hover:text-white'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Difficulty & Word Target */}
          <div className="rounded-lg border border-subtle bg-surface p-5">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label className="font-display text-sm font-semibold text-white">
                  2. Difficulty Level
                </label>
                <div className="mt-3 flex gap-2">
                  {(['beginner', 'intermediate', 'advanced'] as WritingDifficulty[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleDifficultyChange(d)}
                      className={`flex-1 rounded-md border py-2 text-center text-xs transition-all capitalize ${
                        config.difficulty === d
                          ? 'border-lime bg-lime/10 font-semibold text-white'
                          : 'border-subtle bg-surface-elevated/40 text-muted hover:border-white/20 hover:text-white'
                      }`}
                    >
                      {DIFFICULTY_LABELS[d]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-display text-sm font-semibold text-white">
                  Target Word Count
                </label>
                <div className="mt-3 flex items-center gap-3">
                  <input
                    type="number"
                    min={50}
                    max={3000}
                    step={25}
                    value={config.wordTarget}
                    onChange={(e) => onUpdateConfig({ wordTarget: Math.max(50, parseInt(e.target.value) || 100) })}
                    className="w-full rounded-md border border-subtle bg-midnight px-3 py-1.5 font-mono text-sm text-white focus:border-lime focus:outline-none"
                  />
                  <span className="text-xs text-muted whitespace-nowrap">words</span>
                </div>
                <span className="mt-1 block text-[11px] text-muted">
                  Suggested for {DIFFICULTY_LABELS[config.difficulty]}: {DEFAULT_WORD_TARGETS[config.difficulty]} words
                </span>
              </div>
            </div>
          </div>

          {/* Duration & Rules */}
          <div className="rounded-lg border border-subtle bg-surface p-5">
            <label className="font-display text-sm font-semibold text-white">
              3. Session Duration
            </label>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {DURATION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    if (opt.value === 'custom') {
                      const mins = config.customDurationMinutes || 25
                      onUpdateConfig({
                        durationOption: 'custom',
                        customDurationMinutes: mins,
                        durationSeconds: mins * 60,
                      })
                    } else {
                      onUpdateConfig({ durationOption: opt.value })
                    }
                  }}
                  className={`rounded-md border py-2 text-center text-xs font-mono transition-all ${
                    config.durationOption === opt.value
                      ? 'border-lime bg-lime/10 font-bold text-lime'
                      : 'border-subtle bg-surface-elevated/40 text-muted hover:border-white/20 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Custom duration minutes input */}
            {config.durationOption === 'custom' && (
              <div className="mt-3 rounded-md border border-subtle bg-surface-elevated/30 p-3 flex items-center gap-3">
                <label className="text-xs text-muted whitespace-nowrap">
                  Custom Timeframe:
                </label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={config.customDurationMinutes || Math.max(1, Math.round(config.durationSeconds / 60)) || 25}
                  onChange={(e) => {
                    const mins = Math.max(1, Math.min(180, parseInt(e.target.value) || 25))
                    onUpdateConfig({
                      durationOption: 'custom',
                      customDurationMinutes: mins,
                      durationSeconds: mins * 60,
                    })
                  }}
                  aria-label="Custom duration in minutes"
                  className="w-20 rounded border border-subtle bg-midnight px-2.5 py-1 text-xs font-mono text-white focus:border-lime focus:outline-none"
                />
                <span className="text-xs text-muted">minutes (1 to 180)</span>
              </div>
            )}

            {/* Practice Modes */}
            <div className="mt-5 border-t border-subtle pt-4 space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.strictMode}
                  onChange={(e) => onUpdateConfig({ strictMode: e.target.checked })}
                  className="h-4 w-4 rounded border-subtle bg-midnight text-lime focus:ring-lime"
                />
                <span className="text-xs text-muted">
                  <strong className="text-white">Strict Exam Mode</strong> — Disables pausing during the timer
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.spellcheck}
                  onChange={(e) => onUpdateConfig({ spellcheck: e.target.checked })}
                  className="h-4 w-4 rounded border-subtle bg-midnight text-lime focus:ring-lime"
                />
                <span className="text-xs text-muted">
                  Enable browser spellcheck highlights
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Right: Topic Preview and Start (5 cols) */}
        <div className="flex flex-col justify-between space-y-6 lg:col-span-5">
          {topic && (
            <div className="space-y-4">
              <span className="font-display text-sm font-semibold text-white">
                Assigned Topic
              </span>
              <TopicDisplay
                topic={topic}
                onRegenerate={onRegenerateTopic}
                onOpenSelector={() => setSelectorOpen(true)}
              />
            </div>
          )}

          {/* Launch Action */}
          <div className="rounded-lg border border-subtle bg-surface p-6 text-center">
            <p className="mb-4 text-xs text-muted">
              Your essay is automatically saved locally to your browser during composition.
            </p>
            <button
              type="button"
              onClick={onStartWriting}
              className="w-full cursor-pointer rounded-lg bg-lime py-3.5 font-display text-sm font-bold tracking-wide text-midnight transition-all hover:brightness-110 active:brightness-95"
            >
              Start Writing Session &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* Topic selector modal */}
      <TopicSelectorModal
        isOpen={selectorOpen}
        onClose={() => setSelectorOpen(false)}
        onSelectTopic={onSelectTopic}
        currentTopicId={topic?.id}
      />
    </div>
  )
}
