import { useState } from 'react'
import type { RaceSettings, PassageCategory, PassageLength } from '../types/room.types'
import { PASSAGE_CATEGORIES, PASSAGE_LENGTHS } from '../types/room.types'

interface CreateRoomDialogProps {
  isOpen: boolean
  onClose: () => void
  onCreate: (params: { name: string; settings: Partial<RaceSettings> }) => Promise<void>
}

export function CreateRoomDialog({ isOpen, onClose, onCreate }: CreateRoomDialogProps) {
  const [name, setName] = useState('Apex Cup')
  const [category, setCategory] = useState<PassageCategory>('general')
  const [length, setLength] = useState<PassageLength>('medium')
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')
  const [maxPlayers, setMaxPlayers] = useState<number>(4)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Room name cannot be empty')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await onCreate({
        name: name.trim(),
        settings: {
          category,
          length,
          difficulty,
          maxPlayers,
        },
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div
        data-testid="create-room-modal"
        className="w-full max-w-md rounded-2xl bg-surface border border-subtle p-6 shadow-2xl relative"
      >
        <div className="flex items-center justify-between pb-4 border-b border-subtle">
          <div>
            <div className="text-xs font-mono text-lime uppercase tracking-wider">Private Lobby</div>
            <h2 className="text-xl font-display font-bold text-white">Create Race Room</h2>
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
            <label htmlFor="room-name-input" className="block text-xs font-mono text-muted mb-1">
              Room Name
            </label>
            <input
              id="room-name-input"
              data-testid="room-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={32}
              required
              className="w-full px-3 py-2 rounded-lg bg-midnight border border-subtle text-white font-mono text-sm focus:border-lime focus:outline-none"
              placeholder="e.g. Midnight Grand Prix"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="category-select" className="block text-xs font-mono text-muted mb-1">
                Category
              </label>
              <select
                id="category-select"
                data-testid="category-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as PassageCategory)}
                className="w-full px-3 py-2 rounded-lg bg-midnight border border-subtle text-white font-mono text-xs focus:border-lime focus:outline-none capitalize"
              >
                {PASSAGE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="length-select" className="block text-xs font-mono text-muted mb-1">
                Length
              </label>
              <select
                id="length-select"
                data-testid="length-select"
                value={length}
                onChange={(e) => setLength(e.target.value as PassageLength)}
                className="w-full px-3 py-2 rounded-lg bg-midnight border border-subtle text-white font-mono text-xs focus:border-lime focus:outline-none capitalize"
              >
                {PASSAGE_LENGTHS.map((len) => (
                  <option key={len} value={len}>
                    {len}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="difficulty-select" className="block text-xs font-mono text-muted mb-1">
                Difficulty
              </label>
              <select
                id="difficulty-select"
                data-testid="difficulty-select"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                className="w-full px-3 py-2 rounded-lg bg-midnight border border-subtle text-white font-mono text-xs focus:border-lime focus:outline-none capitalize"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <div>
              <label htmlFor="max-players-select" className="block text-xs font-mono text-muted mb-1">
                Max Drivers
              </label>
              <select
                id="max-players-select"
                data-testid="max-players-select"
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-midnight border border-subtle text-white font-mono text-xs focus:border-lime focus:outline-none"
              >
                <option value={2}>2 Players (Duel)</option>
                <option value={3}>3 Players</option>
                <option value={4}>4 Players (Standard)</option>
                <option value={5}>5 Players</option>
                <option value={6}>6 Players (Full Grid)</option>
              </select>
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
              data-testid="confirm-create-room-btn"
              disabled={submitting || !name.trim()}
              className="px-5 py-2 text-xs font-mono font-bold rounded-lg bg-lime text-midnight hover:bg-lime/90 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Launch Lobby →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
