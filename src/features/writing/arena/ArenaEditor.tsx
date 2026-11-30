import { useState, useRef, useEffect } from 'react'
import type { ArenaTopic, ArenaConfig, ArenaMetrics } from './types'

interface ArenaEditorProps {
  topic: ArenaTopic
  config: ArenaConfig
  onComplete: (content: string, metrics: ArenaMetrics) => void
  onAbandon: () => void
}

export function ArenaEditor({
  topic,
  config,
  onComplete,
  onAbandon,
}: ArenaEditorProps) {
  const [content, setContent] = useState('')
  const [focusMode, setFocusMode] = useState(false)
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md')
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  // Timers and metrics state
  const totalDurationSeconds = config.durationMinutes * 60
  const [remainingSeconds, setRemainingSeconds] = useState(totalDurationSeconds)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  // Input telemetry tracking
  const [keystrokes, setKeystrokes] = useState(0)
  const [backspaces, setBackspaces] = useState(0)
  const [timeline, setTimeline] = useState<Array<{ second: number; wpm: number; words: number }>>([])

  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const contentRef = useRef('')
  const lastToastTimeRef = useRef(0)
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const showBlockedToast = (msg: string) => {
    const now = Date.now()
    if (now - lastToastTimeRef.current < 2000) return // Throttle toast notification spam
    lastToastTimeRef.current = now

    setToastMessage(msg)
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current)
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null)
    }, 3200)
  }

  // Focus textarea on mount
  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  // Countdown timer effect
  useEffect(() => {
    if (isPaused) return

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
      setElapsedSeconds((e) => {
        const next = e + 1
        if (next > 0 && next % 5 === 0) {
          const wCount = contentRef.current.trim().split(/\s+/).filter(Boolean).length
          const curWpm = Math.round((wCount / (next / 60)) * 10) / 10
          setTimeline((prev) => [...prev, { second: next, wpm: curWpm, words: wCount }])
        }
        return next
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isPaused])

  // Word count calculations
  const words = content.trim().split(/\s+/).filter(Boolean).length
  const progressPercent = Math.min(100, Math.round((words / config.targetWords) * 100))

  // Composition WPM (manual composition speed across elapsed time)
  const minutes = Math.max(1 / 60, elapsedSeconds / 60)
  const compositionWpm = Math.round((words / minutes) * 10) / 10
  const grossWpm = Math.round(((keystrokes / 5) / minutes) * 10) / 10
  const targetWpm = Math.round((config.targetWords / config.durationMinutes) * 10) / 10

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Intercept keyboard shortcuts for paste (Ctrl+V, Cmd+V, Ctrl+Shift+V)
    if (
      (e.ctrlKey || e.metaKey) &&
      (e.key === 'v' || e.key === 'V')
    ) {
      e.preventDefault()
      showBlockedToast('Paste is disabled in Writing Arena. Compose your response using your own words.')
      return
    }

    // Intercept keyboard shortcuts for copy and cut inside active session (Ctrl+C, Cmd+C, Ctrl+X, Cmd+X)
    if (
      (e.ctrlKey || e.metaKey) &&
      (e.key === 'c' || e.key === 'C' || e.key === 'x' || e.key === 'X')
    ) {
      e.preventDefault()
      showBlockedToast('Copy and cut are disabled in Writing Arena during active composition.')
      return
    }

    if (e.key === 'Backspace' || e.key === 'Delete') {
      setBackspaces((b) => b + 1)
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      setKeystrokes((k) => k + 1)
    }
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    e.preventDefault()
    showBlockedToast('Paste is disabled in Writing Arena. Compose your response using your own words.')
  }

  const handleCopy = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    e.preventDefault()
    showBlockedToast('Copy is disabled during active composition. You can export your essay after submission.')
  }

  const handleCut = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    e.preventDefault()
    showBlockedToast('Cut is disabled during active composition. Use backspace or delete to edit.')
  }

  const handleDrop = (e: React.DragEvent<HTMLTextAreaElement>) => {
    e.preventDefault()
    showBlockedToast('Text drag-and-drop is disabled in Writing Arena.')
  }

  const handleBeforeInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const inputEvent = e.nativeEvent as InputEvent
    if (inputEvent && (inputEvent.inputType === 'insertFromPaste' || inputEvent.inputType === 'insertFromDrop')) {
      e.preventDefault()
      showBlockedToast('External text insertion is disabled in Writing Arena.')
    }
  }

  const handleFinish = () => {
    const finalMetrics: ArenaMetrics = {
      wordCount: words,
      charCount: content.length,
      keystrokes,
      backspaces,
      pastedChars: 0,
      elapsedSeconds,
      remainingSeconds,
      compositionWpm,
      grossWpm,
      targetWpm,
      accuracy: keystrokes > 0 ? Math.max(50, Math.round(((keystrokes - backspaces) / keystrokes) * 100)) : 100,
      wpmTimeline: timeline,
    }

    onComplete(content, finalMetrics)
  }

  // Format time MM:SS
  const mins = Math.floor(remainingSeconds / 60)
  const secs = remainingSeconds % 60
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`

  const isLowTime = remainingSeconds < 120
  const isCriticalTime = remainingSeconds < 30

  return (
    <div className={`relative flex min-h-[calc(100vh-4rem)] flex-col ${focusMode ? 'bg-midnight' : 'bg-midnight/90'}`}>
      {/* Top telemetry bar */}
      <div className={`sticky top-0 z-20 border-b border-subtle bg-surface/90 px-4 py-3 backdrop-blur-md transition-opacity ${focusMode ? 'opacity-30 hover:opacity-100' : 'opacity-100'}`}>
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          {/* Topic summary */}
          <div className="hidden sm:flex flex-col">
            <span className="font-mono text-[10px] uppercase text-lime">{topic.category} · {topic.difficulty}</span>
            <span className="font-display text-sm font-bold text-white line-clamp-1">{topic.title}</span>
          </div>

          {/* Real-time metrics counters */}
          <div className="flex items-center gap-4 sm:gap-6">
            {/* Countdown timer */}
            <div className="flex items-center gap-1.5 font-mono">
              <span className={`text-sm sm:text-base font-bold ${isCriticalTime ? 'text-rose-400 animate-pulse' : isLowTime ? 'text-amber-400' : 'text-white'}`}>
                {formattedTime}
              </span>
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                className="text-[10px] text-muted hover:text-white"
                title={isPaused ? 'Resume timer' : 'Pause timer'}
              >
                {isPaused ? '▶' : '⏸'}
              </button>
            </div>

            {/* Word Progress */}
            <div className="flex items-center gap-2">
              <div className="flex flex-col text-right font-mono">
                <span className="text-xs font-bold text-white">
                  {words} <span className="text-muted">/ {config.targetWords}w</span>
                </span>
                <span className="text-[10px] text-lime">{progressPercent}%</span>
              </div>
              <div className="hidden sm:block h-1.5 w-16 overflow-hidden rounded-full bg-surfaceElevated">
                <div
                  className="h-full bg-lime transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Composition Speed WPM */}
            <div className="flex flex-col font-mono text-right">
              <span className="text-xs font-bold text-lime">{compositionWpm} <span className="text-[10px] text-muted">WPM</span></span>
              <span className="text-[9px] text-muted">Target: {targetWpm}</span>
            </div>
          </div>

          {/* Utility buttons */}
          <div className="flex items-center gap-2">
            {/* Font size picker */}
            <div className="hidden sm:flex items-center rounded-lg border border-subtle bg-surfaceElevated p-0.5 font-mono text-[10px]">
              {(['sm', 'md', 'lg'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFontSize(s)}
                  className={`px-2 py-0.5 rounded ${fontSize === s ? 'bg-lime text-midnight font-bold' : 'text-muted hover:text-white'}`}
                >
                  {s.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Focus mode button */}
            <button
              type="button"
              onClick={() => setFocusMode((f) => !f)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] uppercase transition-colors ${
                focusMode ? 'border-lime bg-lime/10 text-lime' : 'border-subtle bg-surfaceElevated text-muted hover:text-white'
              }`}
            >
              {focusMode ? 'Exit Focus' : 'Focus'}
            </button>

            {/* Finish sprint button */}
            <button
              type="button"
              onClick={handleFinish}
              disabled={words < 10}
              className="rounded-xl bg-lime px-4 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-midnight hover:scale-105 disabled:opacity-40"
            >
              Submit Essay
            </button>
          </div>
        </div>
      </div>

      {/* Main editor canvas */}
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col p-4 sm:p-8">
        {/* Topic prompt banner */}
        {!focusMode && (
          <div className="mb-6 rounded-2xl border border-subtle bg-surface p-4 sm:p-5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-lime">Writing Prompt</span>
            <p className="mt-1 font-display text-base font-semibold text-white">{topic.title}</p>
            <p className="mt-1 font-body text-xs text-muted leading-relaxed">{topic.description}</p>
          </div>
        )}

        {/* Anti-Paste Integrity Banner */}
        <div className="mb-3 flex items-center justify-between rounded-xl border border-subtle bg-surfaceElevated/60 px-3 py-1.5 font-mono text-[11px] text-muted">
          <span>🔒 Manual Typing Only</span>
          <span className="text-lime">External paste &amp; drop disabled</span>
        </div>

        {/* Native distraction-free textarea */}
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => {
            setContent(e.target.value)
            contentRef.current = e.target.value
          }}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onCopy={handleCopy}
          onCut={handleCut}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onBeforeInput={handleBeforeInput}
          placeholder="Compose your original arguments, structured observations, and evidence here..."
          className={`w-full flex-1 resize-none rounded-2xl border border-subtle bg-surface/50 p-6 font-body text-white leading-relaxed placeholder-muted/30 focus:border-lime/80 focus:bg-surface focus:outline-none focus:ring-1 focus:ring-lime ${
            fontSize === 'sm' ? 'text-sm' : fontSize === 'lg' ? 'text-lg' : 'text-base'
          }`}
          style={{ minHeight: '400px' }}
        />

        {/* Floating anti-paste toast notification */}
        {toastMessage && (
          <div className="fixed bottom-8 right-8 z-50 flex items-center gap-3 rounded-2xl border border-lime/40 bg-midnight/95 px-5 py-3 shadow-2xl backdrop-blur-md animate-fade-in text-xs font-mono">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-lime text-midnight font-bold text-[10px]">
              !
            </span>
            <span className="text-white">{toastMessage}</span>
          </div>
        )}

        {/* Footer controls */}
        <div className="mt-4 flex items-center justify-between border-t border-subtle pt-4 text-xs text-muted">
          <div className="flex items-center gap-4 font-mono text-[11px]">
            <span>Keystrokes: <strong className="text-white">{keystrokes}</strong></span>
            <span>Corrections: <strong className="text-white">{backspaces}</strong></span>
            <span>Gross WPM: <strong className="text-white">{grossWpm}</strong></span>
          </div>

          <button
            type="button"
            onClick={onAbandon}
            className="font-mono text-[11px] text-rose-400 hover:underline"
          >
            Abandon Sprint
          </button>
        </div>
      </div>
    </div>
  )
}
