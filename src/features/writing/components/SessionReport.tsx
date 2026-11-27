import { useState } from 'react'
import type { CompletedSession } from '../types/writing.types'
import { CATEGORY_LABELS, DIFFICULTY_LABELS } from '../types/writing.types'
import { SpeedTrendChart } from './SpeedTrendChart'

interface SessionReportProps {
  session: CompletedSession
  onStartAnother: () => void
  onViewHistory: () => void
}

export function SessionReport({
  session,
  onStartAnother,
  onViewHistory,
}: SessionReportProps) {
  const [copied, setCopied] = useState(false)
  const { topic, metrics, config, content, submittedAt, timeExpired } = session

  const formatSeconds = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}m ${s}s`
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback
    }
  }

  const handleDownload = () => {
    const header = `Topic: ${topic.title}\nCategory: ${CATEGORY_LABELS[topic.category]}\nDifficulty: ${DIFFICULTY_LABELS[topic.difficulty]}\nDate: ${new Date(submittedAt).toLocaleString()}\nWords: ${metrics.wordCount}\nComposition WPM: ${metrics.compositionWpm}\n\n${'='.repeat(60)}\n\n`
    const blob = new Blob([header + content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `wordpace-essay-${topic.id}-${new Date(submittedAt).toISOString().split('T')[0]}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 animate-fade-in">
      {/* Header */}
      <div className="border-b border-subtle pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-lime">
              Writing Studio Report
            </span>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Performance Analytics
            </h1>
            <p className="mt-1 text-xs text-muted">
              Submitted on {new Date(submittedAt).toLocaleDateString()} at{' '}
              {new Date(submittedAt).toLocaleTimeString()}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onViewHistory}
              className="rounded-md border border-subtle px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-white/20 hover:text-white"
            >
              Writing History
            </button>
            <button
              type="button"
              onClick={onStartAnother}
              className="rounded-md bg-lime px-4 py-1.5 font-display text-xs font-bold text-midnight transition-all hover:brightness-110"
            >
              Practice Another Topic &rarr;
            </button>
          </div>
        </div>

        {/* Topic details */}
        <div className="mt-4 rounded-lg border border-subtle bg-surface p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-surface-elevated px-2 py-0.5 font-mono text-[10px] text-lime font-medium">
              {CATEGORY_LABELS[topic.category]}
            </span>
            <span className="rounded border border-subtle px-1.5 py-0.5 font-mono text-[10px] text-muted capitalize">
              {DIFFICULTY_LABELS[topic.difficulty]}
            </span>
            {timeExpired && (
              <span className="rounded bg-red-500/20 px-1.5 py-0.5 font-mono text-[10px] text-red-300">
                Time Expired
              </span>
            )}
          </div>
          <h2 className="mt-2 font-display text-lg font-bold text-white">
            {topic.title}
          </h2>
          <p className="mt-1 text-xs text-muted leading-relaxed">
            {topic.description}
          </p>
        </div>
      </div>

      {/* Metrics Grid */}
      <div>
        <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-muted">
          Session Velocity & Discipline
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-subtle bg-surface p-4">
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted">
              Essay Volume
            </span>
            <p className="mt-1 font-mono text-2xl font-bold text-white">
              {metrics.wordCount}
            </p>
            <p className="mt-1 text-[11px] text-muted">
              Target: {config.wordTarget} words ({metrics.targetCompletionPercentage}%)
            </p>
          </div>

          <div className="rounded-lg border border-subtle bg-surface p-4">
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted">
              Composition Speed
            </span>
            <p className="mt-1 font-mono text-2xl font-bold text-lime">
              {metrics.compositionWpm} <span className="text-sm font-normal text-muted">WPM</span>
            </p>
            <p className="mt-1 text-[11px] text-muted">
              Original words per total minute
            </p>
          </div>

          <div className="rounded-lg border border-subtle bg-surface p-4">
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted">
              Gross Typing Speed
            </span>
            <p className="mt-1 font-mono text-2xl font-bold text-white">
              {metrics.grossWpm} <span className="text-sm font-normal text-muted">WPM</span>
            </p>
            <p className="mt-1 text-[11px] text-muted">
              Mechanical keystrokes / 5 / min
            </p>
          </div>

          <div className="rounded-lg border border-subtle bg-surface p-4">
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted">
              Active vs Idle Time
            </span>
            <p className="mt-1 font-mono text-lg font-bold text-white">
              {formatSeconds(metrics.activeWritingSeconds)}
            </p>
            <p className="mt-1 text-[11px] text-muted">
              Idle: {formatSeconds(metrics.idleSeconds)} ({metrics.totalElapsedSeconds > 0 ? Math.round((metrics.idleSeconds / metrics.totalElapsedSeconds) * 100) : 0}% pause)
            </p>
          </div>
        </div>

        {/* Secondary metrics row */}
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
          <div className="rounded border border-subtle bg-surface/50 p-2.5">
            <span className="text-[10px] font-mono text-muted">Total Characters</span>
            <p className="font-mono font-bold text-white">{metrics.characterCount}</p>
          </div>
          <div className="rounded border border-subtle bg-surface/50 p-2.5">
            <span className="text-[10px] font-mono text-muted">Paragraphs</span>
            <p className="font-mono font-bold text-white">{metrics.paragraphCount}</p>
          </div>
          <div className="rounded border border-subtle bg-surface/50 p-2.5">
            <span className="text-[10px] font-mono text-muted">Deletions / Edits</span>
            <p className="font-mono font-bold text-white">{metrics.charactersDeleted} chars</p>
          </div>
          <div className="rounded border border-subtle bg-surface/50 p-2.5">
            <span className="text-[10px] font-mono text-muted">External Pastes</span>
            <p className="font-mono font-bold text-white">{metrics.pasteCount} ({metrics.charactersPasted} chars)</p>
          </div>
        </div>
      </div>

      {/* Speed Trend Chart */}
      {metrics.speedTrend && metrics.speedTrend.length > 1 && (
        <div>
          <SpeedTrendChart data={metrics.speedTrend} height={120} />
        </div>
      )}

      {/* Completed Essay Content */}
      <div className="rounded-lg border border-subtle bg-surface p-5">
        <div className="flex items-center justify-between border-b border-subtle pb-3">
          <h3 className="font-display text-sm font-semibold text-white">
            Completed Essay Preview
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="rounded border border-subtle px-2.5 py-1 text-xs text-muted transition-colors hover:text-white"
            >
              {copied ? 'Copied!' : 'Copy to Clipboard'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="rounded border border-subtle px-2.5 py-1 text-xs text-muted transition-colors hover:text-white"
            >
              Export as .txt
            </button>
          </div>
        </div>
        <div className="mt-4 max-h-96 overflow-y-auto whitespace-pre-wrap font-body text-sm leading-relaxed text-white/90">
          {content}
        </div>
      </div>

      {/* Future AI Evaluation Section */}
      <div className="rounded-lg border border-subtle bg-surface-elevated/40 p-6">
        <div className="flex items-start gap-4">
          <div className="rounded-md bg-lime/10 p-2 text-lime">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
            </svg>
          </div>
          <div>
            <span className="font-mono text-xs uppercase tracking-wider text-lime">
              Coming in Phase 2
            </span>
            <h4 className="mt-1 font-display text-base font-bold text-white">
              Intelligent Qualitative AI Evaluation
            </h4>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              In Phase 2, Wordpace will introduce comprehensive, explainable AI evaluation for
              your essays. It will assess <strong>topic relevance</strong>, <strong>grammatical precision</strong>,{' '}
              <strong>lexical variety</strong>, <strong>structural coherence</strong>, and{' '}
              <strong>argument quality</strong> without superficial grading or fabricated scores.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
