import type { RoomMemberPublic } from '../types/room.types'
import { PlayerSlot } from './PlayerSlot'

interface PlayerGridProps {
  members: RoomMemberPublic[]
  maxPlayers: number
  currentUserId: string
  isHostUser: boolean
  onKickMember?: (targetUserId: string) => void
  disabled?: boolean
}

export function PlayerGrid({
  members,
  maxPlayers,
  currentUserId,
  isHostUser,
  onKickMember,
  disabled = false,
}: PlayerGridProps) {
  // Render slots from 1 to maxPlayers
  const slots = Array.from({ length: maxPlayers }, (_, i) => {
    const member = members[i]
    return (
      <PlayerSlot
        key={member ? member.id : `empty-${i}`}
        member={member}
        slotNumber={i + 1}
        isCurrentPlayer={member ? member.id === currentUserId : false}
        isHostUser={isHostUser}
        onKick={onKickMember}
        disabled={disabled}
      />
    )
  })

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs font-mono text-muted">
        <span>
          Starting Grid ({members.length}/{maxPlayers} Drivers)
        </span>
        <span>All drivers must be ready to launch</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">{slots}</div>
    </div>
  )
}
