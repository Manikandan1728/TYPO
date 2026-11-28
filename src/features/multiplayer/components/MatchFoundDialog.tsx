import { useState, useEffect } from 'react'
import type { MatchOfferPublic } from '../types/social.types'

interface MatchFoundDialogProps {
  offer: MatchOfferPublic
  currentUserId: string
  onAccept: (offerId: string) => void
  onDecline: (offerId: string) => void
}

export function MatchFoundDialog({
  offer,
  currentUserId,
  onAccept,
  onDecline,
}: MatchFoundDialogProps) {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(15)

  useEffect(() => {
    const update = () => {
      const remaining = Math.max(0, Math.ceil((offer.expiresAt - Date.now()) / 1000))
      setSecondsRemaining(remaining)
      if (remaining === 0) {
        onDecline(offer.id)
      }
    }
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [offer, onDecline])

  const myState = offer.participants.find((p) => p.userId === currentUserId)?.accepted
  const acceptedCount = offer.participants.filter((p) => p.accepted === true).length

  return (
    <div
      data-testid="match-found-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in"
    >
      <div className="bg-[#151517] border border-lime-500/50 rounded-2xl p-6 max-w-md w-full shadow-2xl text-center">
        <div className="w-12 h-12 rounded-full bg-lime-500/10 border border-lime-500/30 flex items-center justify-center text-lime-400 font-bold mx-auto mb-3 text-xl">
          🏎️
        </div>

        <h3 className="text-white text-lg font-bold tracking-wide font-display mb-1">
          Match Found!
        </h3>
        <p className="text-xs text-[#999999] mb-5">
          A Grand Prix grid has been formed. Confirm your entry before time runs out.
        </p>

        {/* Progress & Deadline */}
        <div className="bg-[#1C1C1F] border border-[#2A2A2E] rounded-xl p-4 mb-5 text-left">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-zinc-400">Acceptance Deadline</span>
            <span className="font-mono font-bold text-lime-400 bg-lime-950/40 px-2 py-0.5 rounded border border-lime-800/40">
              {secondsRemaining}s
            </span>
          </div>

          <div className="flex items-center justify-between text-xs mb-3">
            <span className="text-zinc-400">Drivers Ready</span>
            <span className="text-white font-semibold">
              {acceptedCount} of {offer.participantCount}
            </span>
          </div>

          {/* Acceptance Progress Bar */}
          <div className="w-full bg-zinc-900 h-2 rounded-full overflow-hidden border border-[#2A2A2E]">
            <div
              className="bg-lime-400 h-full transition-all duration-300"
              style={{ width: `${(acceptedCount / offer.participantCount) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Participants Grid */}
        <div className="grid grid-cols-2 gap-2 mb-6 text-left">
          {offer.participants.map((p) => (
            <div
              key={p.userId}
              className="p-2.5 rounded-lg bg-[#1C1C1F] border border-[#2A2A2E] flex items-center justify-between"
            >
              <span className="text-xs text-white truncate max-w-[100px]">{p.displayName}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                  p.accepted === true
                    ? 'bg-lime-500/20 text-lime-400'
                    : p.accepted === false
                    ? 'bg-red-500/20 text-red-400'
                    : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {p.accepted === true ? 'Ready' : p.accepted === false ? 'Declined' : 'Waiting'}
              </span>
            </div>
          ))}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {myState === true ? (
            <div className="w-full py-2.5 bg-lime-500/10 border border-lime-500/30 text-lime-400 text-xs font-semibold rounded-lg flex items-center justify-center gap-2">
              <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse"></span>
              Accepted! Waiting for other drivers...
            </div>
          ) : (
            <>
              <button
                data-testid="accept-match-btn"
                onClick={() => onAccept(offer.id)}
                className="flex-1 py-2.5 bg-lime-500 hover:bg-lime-400 text-black text-xs font-bold rounded-lg transition shadow-md"
              >
                Accept Match
              </button>
              <button
                data-testid="decline-match-btn"
                onClick={() => onDecline(offer.id)}
                className="px-5 py-2.5 bg-[#1C1C1F] hover:bg-zinc-800 text-zinc-400 hover:text-white text-xs font-semibold rounded-lg border border-[#2A2A2E] transition"
              >
                Decline
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
