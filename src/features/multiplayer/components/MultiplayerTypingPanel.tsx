import { useEffect, useRef } from 'react'
import type { AuthoritativePassage } from '../types/race.types'

interface MultiplayerTypingPanelProps {
  passage: AuthoritativePassage
  cursorIndex: number
  isBlocked: boolean
  isFinished: boolean
  disabled: boolean
  onKeyInput: (key: string) => void
}

export function MultiplayerTypingPanel({
  passage,
  cursorIndex,
  isBlocked,
  isFinished,
  disabled,
  onKeyInput,
}: MultiplayerTypingPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disabled || isFinished) return

      // Prevent space or backspace scrolling window
      if (e.key === ' ' || e.key === 'Backspace') {
        e.preventDefault()
      }

      onKeyInput(e.key)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [disabled, isFinished, onKeyInput])

  const text = passage.text
  const completedText = text.slice(0, cursorIndex)
  const currentChar = text[cursorIndex] || ''
  const remainingText = text.slice(cursorIndex + 1)

  return (
    <div
      ref={containerRef}
      data-testid="multiplayer-typing-panel"
      className={`p-6 rounded-2xl border transition-all ${
        isBlocked
          ? 'border-red-500/60 bg-red-500/5 shadow-lg shadow-red-500/5'
          : 'border-subtle bg-surface'
      }`}
    >
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-subtle">
        <div className="text-xs font-mono text-muted">
          Passage: <span className="text-white font-bold">{passage.title}</span> • {passage.genre}
        </div>
        <div className="text-xs font-mono">
          {isBlocked ? (
            <span data-testid="strict-error-banner" className="text-red-400 font-bold">
              ⚠️ Strict Mistake Barrier! Press [Backspace] to clear error.
            </span>
          ) : isFinished ? (
            <span className="text-lime font-bold">🏁 Passage Complete!</span>
          ) : (
            <span className="text-muted">Type the characters in sequence</span>
          )}
        </div>
      </div>

      {/* Passage character render */}
      <div
        data-testid="passage-display"
        className="text-lg sm:text-xl font-mono leading-relaxed select-none tracking-wide"
      >
        <span className="text-lime">{completedText}</span>

        {currentChar && (
          <span
            data-testid="active-cursor-char"
            className={`px-0.5 rounded ${
              isBlocked
                ? 'bg-red-500 text-white animate-pulse'
                : 'bg-lime text-midnight underline font-bold'
            }`}
          >
            {currentChar === ' ' ? '␣' : currentChar}
          </span>
        )}

        <span className="text-muted/60">{remainingText}</span>
      </div>

      <div className="mt-4 pt-3 border-t border-subtle flex items-center justify-between text-xs font-mono text-muted">
        <div>
          Characters: {cursorIndex} / {passage.characterCount}
        </div>
        <div>Active Focus: Ready to accept physical keystrokes</div>
      </div>
    </div>
  )
}
