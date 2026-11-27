import type { RaceSettings, PassageCategory, PassageLength } from '../types/room.types'
import { PASSAGE_CATEGORIES, PASSAGE_LENGTHS } from '../types/room.types'

interface RaceSettingsPanelProps {
  settings: RaceSettings
  isHost: boolean
  onUpdateSettings?: (updates: Partial<RaceSettings>) => Promise<void>
  disabled?: boolean
}

export function RaceSettingsPanel({
  settings,
  isHost,
  onUpdateSettings,
  disabled = false,
}: RaceSettingsPanelProps) {
  return (
    <div className="p-4 rounded-xl border border-subtle bg-surface">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-subtle">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">Race Configuration</div>
        <div className="text-[11px] font-mono text-muted">
          {isHost ? (
            <span className="text-lime font-semibold">Host Editable</span>
          ) : (
            <span>Read-Only</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Category */}
        <div>
          <label htmlFor="settings-category" className="block text-[11px] font-mono text-muted mb-1">
            Category
          </label>
          {isHost && onUpdateSettings ? (
            <select
              id="settings-category"
              data-testid="settings-category-select"
              value={settings.category}
              disabled={disabled}
              onChange={(e) => onUpdateSettings({ category: e.target.value as PassageCategory })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-midnight border border-subtle text-white font-mono text-xs focus:border-lime focus:outline-none capitalize disabled:opacity-50"
            >
              {PASSAGE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          ) : (
            <div className="px-2.5 py-1.5 rounded-lg bg-midnight border border-subtle text-white font-mono text-xs capitalize truncate">
              {settings.category}
            </div>
          )}
        </div>

        {/* Length */}
        <div>
          <label htmlFor="settings-length" className="block text-[11px] font-mono text-muted mb-1">
            Length
          </label>
          {isHost && onUpdateSettings ? (
            <select
              id="settings-length"
              data-testid="settings-length-select"
              value={settings.length}
              disabled={disabled}
              onChange={(e) => onUpdateSettings({ length: e.target.value as PassageLength })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-midnight border border-subtle text-white font-mono text-xs focus:border-lime focus:outline-none capitalize disabled:opacity-50"
            >
              {PASSAGE_LENGTHS.map((len) => (
                <option key={len} value={len}>
                  {len}
                </option>
              ))}
            </select>
          ) : (
            <div className="px-2.5 py-1.5 rounded-lg bg-midnight border border-subtle text-white font-mono text-xs capitalize truncate">
              {settings.length}
            </div>
          )}
        </div>

        {/* Difficulty */}
        <div>
          <label htmlFor="settings-difficulty" className="block text-[11px] font-mono text-muted mb-1">
            Difficulty
          </label>
          {isHost && onUpdateSettings ? (
            <select
              id="settings-difficulty"
              data-testid="settings-difficulty-select"
              value={settings.difficulty}
              disabled={disabled}
              onChange={(e) =>
                onUpdateSettings({ difficulty: e.target.value as 'easy' | 'medium' | 'hard' })
              }
              className="w-full px-2.5 py-1.5 rounded-lg bg-midnight border border-subtle text-white font-mono text-xs focus:border-lime focus:outline-none capitalize disabled:opacity-50"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          ) : (
            <div className="px-2.5 py-1.5 rounded-lg bg-midnight border border-subtle text-white font-mono text-xs capitalize truncate">
              {settings.difficulty}
            </div>
          )}
        </div>

        {/* Max Players */}
        <div>
          <label htmlFor="settings-max-players" className="block text-[11px] font-mono text-muted mb-1">
            Max Grid
          </label>
          {isHost && onUpdateSettings ? (
            <select
              id="settings-max-players"
              data-testid="settings-max-players-select"
              value={settings.maxPlayers}
              disabled={disabled}
              onChange={(e) => onUpdateSettings({ maxPlayers: Number(e.target.value) })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-midnight border border-subtle text-white font-mono text-xs focus:border-lime focus:outline-none disabled:opacity-50"
            >
              <option value={2}>2 Players</option>
              <option value={3}>3 Players</option>
              <option value={4}>4 Players</option>
              <option value={5}>5 Players</option>
              <option value={6}>6 Players</option>
            </select>
          ) : (
            <div className="px-2.5 py-1.5 rounded-lg bg-midnight border border-subtle text-white font-mono text-xs truncate">
              {settings.maxPlayers} Drivers
            </div>
          )}
        </div>
      </div>

      {isHost && (
        <div className="mt-3 text-[11px] font-mono text-amber-400/80">
          ⚠️ Modifying race configuration will reset all drivers to unready status.
        </div>
      )}
    </div>
  )
}
