import { useState, useEffect } from 'react'
import type { RaceInvitationSummary } from '../types/social.types'

interface IncomingInvitationDialogProps {
  invitation: RaceInvitationSummary | null
  onAccept: (invitationId: string) => void
  onDecline: (invitationId: string) => void
}

export function IncomingInvitationDialog({
  invitation,
  onAccept,
  onDecline,
}: IncomingInvitationDialogProps) {
  const [remainingSec, setRemainingSec] = useState<number>(60)

  useEffect(() => {
    if (!invitation) return

    const updateTimer = () => {
      const remaining = Math.max(0, Math.ceil((invitation.expiresAt - Date.now()) / 1000))
      setRemainingSec(remaining)
      if (remaining === 0) {
        onDecline(invitation.id)
      }
    }

    updateTimer()
    const interval = setInterval(updateTimer, 1000)
    return () => clearInterval(interval)
  }, [invitation, onDecline])

  if (!invitation) return null

  return (
    <div
      data-testid="incoming-invitation-dialog"
      className="fixed bottom-6 right-6 z-50 w-96 bg-[#151517] border border-lime-500/40 rounded-xl p-5 shadow-2xl animate-fade-in"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-lime-500/10 border border-lime-500/30 flex items-center justify-center text-lime-400 font-bold">
            🏁
          </div>
          <div>
            <h4 className="text-white text-sm font-semibold tracking-wide">Race Invitation</h4>
            <p className="text-xs text-[#999999]">From {invitation.senderDisplayName}</p>
          </div>
        </div>
        <span className="text-xs font-mono text-lime-400 bg-lime-950/40 px-2 py-0.5 rounded border border-lime-800/40">
          {remainingSec}s
        </span>
      </div>

      <div className="bg-[#1C1C1F] border border-[#2A2A2E] rounded-lg p-3 mb-4 text-xs text-zinc-300">
        <div className="flex justify-between mb-1">
          <span className="text-zinc-500">Room:</span>
          <span className="font-semibold text-white">{invitation.roomName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-500">Code:</span>
          <span className="font-mono text-lime-400 tracking-wider font-bold">{invitation.roomCode}</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          data-testid="accept-invitation-btn"
          onClick={() => onAccept(invitation.id)}
          className="flex-1 py-2 bg-lime-500 hover:bg-lime-400 text-black font-semibold text-xs rounded-lg transition shadow-md"
        >
          Accept & Join
        </button>
        <button
          data-testid="decline-invitation-btn"
          onClick={() => onDecline(invitation.id)}
          className="px-4 py-2 bg-[#1C1C1F] hover:bg-zinc-800 text-zinc-400 hover:text-white font-medium text-xs rounded-lg border border-[#2A2A2E] transition"
        >
          Decline
        </button>
      </div>
    </div>
  )
}
