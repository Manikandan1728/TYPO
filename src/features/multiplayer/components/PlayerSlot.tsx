import type { RoomMemberPublic } from '../types/room.types'

interface PlayerSlotProps {
  member?: RoomMemberPublic
  slotNumber: number
  isCurrentPlayer: boolean
  isHostUser: boolean
  onKick?: (targetUserId: string) => void
  disabled?: boolean
}

export function PlayerSlot({
  member,
  slotNumber,
  isCurrentPlayer,
  isHostUser,
  onKick,
  disabled = false,
}: PlayerSlotProps) {
  if (!member) {
    return (
      <div
        data-testid={`player-slot-empty-${slotNumber}`}
        className="p-4 rounded-xl border border-dashed border-subtle/70 bg-midnight/50 flex flex-col items-center justify-center min-h-[140px] text-center"
      >
        <div className="w-8 h-8 rounded-full border border-subtle flex items-center justify-center text-xs font-mono text-muted mb-2">
          {slotNumber}
        </div>
        <div className="text-xs font-mono text-muted/60">Waiting for Driver...</div>
      </div>
    )
  }

  return (
    <div
      data-testid={`player-slot-${member.id}`}
      className={`p-4 rounded-xl border relative transition-all min-h-[140px] flex flex-col justify-between ${
        member.isReady
          ? 'border-lime/60 bg-lime/5 shadow-md shadow-lime/5'
          : 'border-subtle bg-surface'
      } ${!member.isConnected ? 'opacity-60 border-amber-500/40' : ''}`}
    >
      {/* Top row: Slot, Host badge, Kick */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-midnight border border-subtle text-muted">
            P{slotNumber}
          </span>
          {member.isHost && (
            <span
              data-testid="host-badge"
              className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1"
            >
              👑 HOST
            </span>
          )}
          {isCurrentPlayer && (
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-lime/20 text-lime border border-lime/30">
              YOU
            </span>
          )}
        </div>

        {/* Kick option (host only, cannot kick self) */}
        {isHostUser && !member.isHost && onKick && (
          <button
            type="button"
            data-testid={`kick-btn-${member.id}`}
            disabled={disabled}
            onClick={() => onKick(member.id)}
            className="text-[10px] font-mono text-muted hover:text-red-400 p-1 transition-colors"
            title="Kick Driver"
          >
            ✕ Kick
          </button>
        )}
      </div>

      {/* Middle row: Driver Details & Vehicle */}
      <div className="my-2 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-midnight border border-subtle flex items-center justify-center font-bold text-sm text-lime uppercase">
          {member.avatar ? member.avatar.slice(0, 2) : member.displayName.slice(0, 2)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-white truncate flex items-center gap-1.5">
            <span className="truncate">{member.displayName}</span>
            {!member.isConnected && (
              <span
                data-testid="reconnecting-tag"
                className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40"
              >
                Reconnecting...
              </span>
            )}
          </div>
          <div className="text-xs font-mono text-muted truncate">
            @{member.username} • <span className="text-lime">{member.vehicleId}</span>
          </div>
        </div>
      </div>

      {/* Bottom row: Ready status badge */}
      <div className="pt-2 border-t border-subtle/50 flex items-center justify-between">
        <div className="text-[11px] font-mono text-muted">Status:</div>
        <div
          data-testid={`ready-indicator-${member.id}`}
          className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1.5 ${
            member.isReady
              ? 'bg-lime text-midnight'
              : 'bg-midnight text-muted border border-subtle'
          }`}
        >
          {member.isReady ? '✓ READY' : 'NOT READY'}
        </div>
      </div>
    </div>
  )
}
