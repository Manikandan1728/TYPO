import type { UserPresenceSnapshot } from '../types/social.types'

interface OnlineFriendsPanelProps {
  friends: UserPresenceSnapshot[]
  onInvite: (userId: string) => void
  currentRoomId?: string
}

export function OnlineFriendsPanel({ friends, onInvite, currentRoomId }: OnlineFriendsPanelProps) {
  const getStatusColor = (state: string) => {
    switch (state) {
      case 'available':
        return 'bg-lime-500'
      case 'in_lobby':
        return 'bg-amber-400'
      case 'racing':
        return 'bg-purple-400 animate-pulse'
      case 'writing':
        return 'bg-blue-400'
      case 'away':
        return 'bg-zinc-500'
      default:
        return 'bg-zinc-700'
    }
  }

  const getStatusLabel = (item: UserPresenceSnapshot) => {
    if (item.state === 'available') return 'Available'
    if (item.state === 'in_lobby') return 'In Lobby'
    if (item.state === 'racing') return 'In Grand Prix Race'
    if (item.state === 'writing') return item.activityLabel || 'In Studio'
    if (item.state === 'away') return 'Away'
    return 'Offline'
  }

  return (
    <div data-testid="online-friends-panel" className="bg-[#151517] border border-[#2A2A2E] rounded-xl p-5 shadow-lg">
      <div className="flex items-center justify-between mb-4 border-b border-[#2A2A2E] pb-3">
        <h3 className="text-white font-display text-sm tracking-wide uppercase font-semibold flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-lime-400"></span>
          Online Friends
        </h3>
        <span className="text-xs text-[#999999] bg-[#1C1C1F] px-2 py-0.5 rounded-full border border-[#2A2A2E]">
          {friends.filter((f) => f.state !== 'offline').length} online
        </span>
      </div>

      {friends.length === 0 ? (
        <div className="text-center py-6 text-zinc-500 text-sm">
          No friends currently online.
        </div>
      ) : (
        <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
          {friends.map((friend) => {
            const isOnline = friend.state !== 'offline'
            const canInvite = isOnline && friend.state === 'available' && currentRoomId

            return (
              <div
                key={friend.userId}
                className="flex items-center justify-between p-2.5 rounded-lg bg-[#1C1C1F] border border-[#2A2A2E] hover:border-zinc-700 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-white uppercase">
                      {friend.username.substring(0, 2)}
                    </div>
                    <span
                      className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[#1C1C1F] ${getStatusColor(
                        friend.state,
                      )}`}
                    ></span>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-white tracking-wide">{friend.displayName}</div>
                    <div className="text-[11px] text-[#999999] flex items-center gap-1.5">
                      <span>@{friend.username}</span>
                      <span>•</span>
                      <span className="capitalize">{getStatusLabel(friend)}</span>
                    </div>
                  </div>
                </div>

                {canInvite && (
                  <button
                    data-testid={`invite-friend-${friend.userId}`}
                    onClick={() => onInvite(friend.userId)}
                    className="px-3 py-1 bg-lime-500 hover:bg-lime-400 text-black text-xs font-semibold rounded-md transition shadow-sm"
                  >
                    Invite
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
