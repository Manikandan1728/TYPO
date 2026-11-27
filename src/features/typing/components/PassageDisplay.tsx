import { useEffect, useRef } from 'react'
import type { TypingEngineState } from '../engine/typingEngine'

interface PassageDisplayProps {
  readonly engineState: TypingEngineState
  readonly onFocusRequested?: () => void
  readonly disabled?: boolean
}

export function PassageDisplay({
  engineState,
  onFocusRequested,
  disabled = false,
}: PassageDisplayProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const caretRef = useRef<HTMLSpanElement>(null)

  // Scroll to keep caret in view if text overflows vertically
  useEffect(() => {
    if (caretRef.current && containerRef.current) {
      const caretTop = caretRef.current.offsetTop
      const containerHeight = containerRef.current.clientHeight
      const currentScroll = containerRef.current.scrollTop

      let targetTop: number | null = null
      if (caretTop > currentScroll + containerHeight - 60) {
        targetTop = caretTop - 40
      } else if (caretTop < currentScroll + 20) {
        targetTop = Math.max(0, caretTop - 20)
      }

      if (targetTop !== null) {
        if (typeof containerRef.current.scrollTo === 'function') {
          containerRef.current.scrollTo({
            top: targetTop,
            behavior: 'smooth',
          })
        } else {
          containerRef.current.scrollTop = targetTop
        }
      }
    }
  }, [engineState.cursorIndex])

  return (
    <div
      ref={containerRef}
      onClick={onFocusRequested}
      className={`relative max-h-64 min-h-[140px] w-full overflow-y-auto rounded-2xl border border-subtle bg-midnight/95 p-6 font-mono text-xl leading-loose select-none cursor-text transition-all ${
        disabled ? 'opacity-60 cursor-not-allowed' : 'focus-within:border-lime/40'
      }`}
      tabIndex={0}
      aria-label="Typing passage display"
    >
      {/* Passage Words and Characters */}
      <div className="flex flex-wrap gap-x-3 gap-y-2">
        {engineState.words.map((wordProgress, wIdx) => {
          let wordCharOffset = 0
          for (let i = 0; i < wIdx; i++) {
            wordCharOffset += engineState.words[i].characters.length
          }

          return (
            <span key={wIdx} className="inline-flex whitespace-nowrap">
              {wordProgress.characters.map((charProgress, cIdx) => {
                const globalIndex = wordCharOffset + cIdx
                const isCursor = globalIndex === engineState.cursorIndex
                const state = engineState.characterStates[globalIndex] ?? 'untyped'

                let stateClasses = 'text-muted/50'
                if (state === 'correct') {
                  stateClasses = 'text-white'
                } else if (state === 'incorrect') {
                  stateClasses =
                    'text-rose-400 bg-rose-500/20 underline decoration-rose-500 decoration-2 rounded-[2px]'
                } else if (state === 'corrected') {
                  stateClasses = 'text-emerald-300'
                }

                // Display spaces as visible non-breaking width or dot if error
                const isSpace = charProgress.char === ' '

                return (
                  <span
                    key={cIdx}
                    ref={isCursor ? caretRef : undefined}
                    className={`relative inline-block transition-colors duration-75 ${stateClasses} ${
                      isCursor
                        ? 'border-l-2 border-lime pl-[1px] -ml-[1px] animate-[pulse_1s_infinite]'
                        : ''
                    }`}
                  >
                    {isSpace ? (
                      state === 'incorrect' ? (
                        <span className="text-rose-400">&middot;</span>
                      ) : (
                        '\u00A0'
                      )
                    ) : (
                      charProgress.char
                    )}
                  </span>
                )
              })}
            </span>
          )
        })}

        {/* Trailing Caret if at very end */}
        {engineState.cursorIndex >= engineState.passageText.length && (
          <span
            ref={caretRef}
            className="inline-block h-6 w-2 border-l-2 border-lime animate-pulse"
          />
        )}
      </div>
    </div>
  )
}
