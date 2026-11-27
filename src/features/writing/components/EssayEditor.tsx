import { useRef, useEffect } from 'react'
import type { EditorFontSize } from '../types/writing.types'

interface EssayEditorProps {
  content: string
  onChange: (value: string) => void
  onPaste: (pastedText: string) => void
  fontSize: EditorFontSize
  onChangeFontSize: (size: EditorFontSize) => void
  spellcheck: boolean
  focusMode: boolean
  onToggleFocusMode: () => void
  isSaving: boolean
  lastSaved: number | null
  hasUnsavedChanges: boolean
  wordCount: number
  characterCount: number
  paragraphCount: number
  onSubmit: () => void
  onReset: () => void
  disabled?: boolean
}

export function EssayEditor({
  content,
  onChange,
  onPaste,
  fontSize,
  onChangeFontSize,
  spellcheck,
  focusMode,
  onToggleFocusMode,
  isSaving,
  lastSaved,
  hasUnsavedChanges,
  wordCount,
  characterCount,
  paragraphCount,
  onSubmit,
  onReset,
  disabled = false,
}: EssayEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Focus textarea on mount or when unpausing
  useEffect(() => {
    if (!disabled && textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [disabled])

  const fontSizeClass =
    fontSize === 'sm'
      ? 'text-sm leading-relaxed'
      : fontSize === 'lg'
      ? 'text-lg leading-loose'
      : 'text-base leading-relaxed'

  const handlePasteEvent = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const text = e.clipboardData.getData('text')
    if (text) {
      onPaste(text)
    }
  }

  // Handle keyboard shortcuts (Ctrl+Enter to submit, Ctrl+Shift+F for focus)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      onSubmit()
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'F' || e.key === 'f')) {
      e.preventDefault()
      onToggleFocusMode()
    }
  }

  const formatLastSaved = (ts: number | null) => {
    if (!ts) return 'Not saved yet'
    return 'Saved'
  }

  return (
    <div
      className={`flex flex-col rounded-lg border border-subtle bg-surface transition-all ${
        focusMode ? 'min-h-[75vh]' : 'min-h-[60vh]'
      }`}
    >
      {/* Editor Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle px-4 py-2.5 text-xs text-muted">
        {/* Autosave status */}
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              isSaving
                ? 'bg-amber-400 animate-ping'
                : hasUnsavedChanges
                ? 'bg-amber-400'
                : 'bg-lime'
            }`}
          />
          <span className="font-mono text-[11px]">
            {isSaving
              ? 'Saving draft...'
              : hasUnsavedChanges
              ? 'Unsaved changes'
              : `Draft saved ${formatLastSaved(lastSaved)}`}
          </span>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-2">
          {/* Font size picker */}
          <div className="flex items-center rounded border border-subtle bg-surface-elevated/40 p-0.5">
            <button
              type="button"
              onClick={() => onChangeFontSize('sm')}
              className={`rounded px-2 py-0.5 text-[11px] ${
                fontSize === 'sm' ? 'bg-white/10 font-semibold text-white' : 'text-muted hover:text-white'
              }`}
              title="Small text size"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => onChangeFontSize('base')}
              className={`rounded px-2 py-0.5 text-[11px] ${
                fontSize === 'base' ? 'bg-white/10 font-semibold text-white' : 'text-muted hover:text-white'
              }`}
              title="Standard text size"
            >
              A
            </button>
            <button
              type="button"
              onClick={() => onChangeFontSize('lg')}
              className={`rounded px-2 py-0.5 text-[11px] ${
                fontSize === 'lg' ? 'bg-white/10 font-semibold text-white' : 'text-muted hover:text-white'
              }`}
              title="Large text size"
            >
              A+
            </button>
          </div>

          {/* Focus Mode button */}
          <button
            type="button"
            onClick={onToggleFocusMode}
            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              focusMode
                ? 'border-lime bg-lime/10 text-lime'
                : 'border-subtle text-muted hover:border-muted hover:text-white'
            }`}
            title="Toggle Focus Mode (Ctrl+Shift+F)"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
            </svg>
            <span>{focusMode ? 'Exit Focus' : 'Focus Mode'}</span>
          </button>
        </div>
      </div>

      {/* Editor Textarea */}
      <div className="flex-1 p-4 sm:p-6">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => onChange(e.target.value)}
          onPaste={handlePasteEvent}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          spellCheck={spellcheck}
          placeholder="Begin composing your essay here. Structure your arguments with clear paragraphs..."
          aria-label="Essay composition editor"
          className={`h-full min-h-[420px] w-full resize-y bg-transparent font-body text-white placeholder-muted/60 focus:outline-none ${fontSizeClass}`}
        />
      </div>

      {/* Bottom Status & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-subtle px-4 py-3">
        {/* Statistics counter */}
        <div className="flex items-center gap-4 text-xs font-mono text-muted">
          <span>
            <strong className="text-white">{wordCount}</strong> words
          </span>
          <span>
            <strong className="text-white">{characterCount}</strong> chars
          </span>
          <span>
            <strong className="text-white">{paragraphCount}</strong> paras
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onReset}
            className="rounded border border-subtle px-3 py-1.5 text-xs text-muted transition-colors hover:border-red-400/40 hover:text-red-400"
            title="Reset essay"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={onSubmit}
            className="cursor-pointer rounded-md bg-lime px-5 py-2 font-display text-xs font-bold text-midnight transition-all hover:brightness-110 active:brightness-95"
            title="Submit essay for performance metrics (Ctrl+Enter)"
          >
            Submit Essay &rarr;
          </button>
        </div>
      </div>
    </div>
  )
}
