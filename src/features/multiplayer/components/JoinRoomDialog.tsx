import { useState } from 'react'

interface JoinRoomDialogProps {
  isOpen: boolean
  initialCode?: string
  onClose: () => void
  onJoin: (code: string) => Promise<void>
}

export function JoinRoomDialog({ isOpen, initialCode = '', onClose, onJoin }: JoinRoomDialogProps) {
  const [code, setCode] = useState(() => initialCode.toUpperCase().trim())
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Keep in sync when initialCode prop changes when modal opens
  const [prevInitialCode, setPrevInitialCode] = useState(initialCode)
  if (initialCode !== prevInitialCode) {
    setPrevInitialCode(initialCode)
    setCode(initialCode.toUpperCase().trim())
  }

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanCode = code.toUpperCase().trim()
    if (cleanCode.length !== 6) {
      setError('Room code must be exactly 6 characters')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await onJoin(cleanCode)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join room')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div
        data-testid="join-room-modal"
        className="w-full max-w-sm rounded-2xl bg-surface border border-subtle p-6 shadow-2xl relative"
      >
        <div className="flex items-center justify-between pb-4 border-b border-subtle">
          <div>
            <div className="text-xs font-mono text-lime uppercase tracking-wider">Access Code</div>
            <h2 className="text-xl font-display font-bold text-white">Join Private Lobby</h2>
          </div>
          <button
            onClick={onClose}
            className="text-muted hover:text-white font-mono text-lg transition-colors"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-mono">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="join-room-code-input" className="block text-xs font-mono text-muted mb-1">
              6-Character Passcode
            </label>
            <input
              id="join-room-code-input"
              data-testid="join-room-code-input"
              type="text"
              value={code}
              onChange={(e) => {
                const upper = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
                setCode(upper)
              }}
              placeholder="e.g. 29XF7K"
              maxLength={6}
              autoFocus
              required
              className="w-full px-3 py-3 rounded-lg bg-midnight border border-subtle text-white font-mono text-center tracking-widest text-lg font-bold focus:border-lime focus:outline-none"
            />
            <div className="text-[11px] font-mono text-muted mt-1 text-center">
              Letters & numbers (omits 0, O, 1, I, L)
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-subtle">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-mono rounded-lg border border-subtle text-muted hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="confirm-join-room-btn"
              disabled={submitting || code.length !== 6}
              className="px-5 py-2 text-xs font-mono font-bold rounded-lg bg-lime text-midnight hover:bg-lime/90 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Entering...' : 'Enter Paddock →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
