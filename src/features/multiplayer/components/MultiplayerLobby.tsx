import { useState } from 'react'
import type { RoomSnapshot, RaceSettings, VehicleAvatarId } from '../types/room.types'
import { PlayerGrid } from './PlayerGrid'
import { RaceSettingsPanel } from './RaceSettingsPanel'
import { VehicleSelector } from './VehicleSelector'
import { ReadyControl } from './ReadyControl'

interface MultiplayerLobbyProps {
  room: RoomSnapshot
  currentUserId: string
  onToggleReady: (isReady: boolean) => Promise<void>
  onSelectVehicle: (vehicleId: VehicleAvatarId) => Promise<void>
  onUpdateSettings: (settings: Partial<RaceSettings>) => Promise<void>
  onKickMember: (targetUserId: string) => Promise<void>
  onLeaveRoom: () => Promise<void>
  onStartRace?: () => Promise<void>
  disabled?: boolean
}

export function MultiplayerLobby({
  room,
  currentUserId,
  onToggleReady,
  onSelectVehicle,
  onUpdateSettings,
  onKickMember,
  onLeaveRoom,
  onStartRace,
  disabled = false,
}: MultiplayerLobbyProps) {
  const [copiedCode, setCopiedCode] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [showCloseModal, setShowCloseModal] = useState(false)

  const currentMember = room.members.find((m) => m.id === currentUserId)
  const isHost = room.hostId === currentUserId
  const isReady = currentMember?.isReady ?? false
  const isAllReady = room.state === 'ready'

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2000)
    } catch {
      // Fallback
    }
  }

  const copyInviteLink = async () => {
    try {
      const inviteUrl = `${window.location.origin}/multiplayer?join=${room.code}`
      await navigator.clipboard.writeText(inviteUrl)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      // Fallback
    }
  }

  return (
    <div data-testid="multiplayer-lobby" className="space-y-6">
      {/* Header bar: Room Name, Code badge, Invite copy, Leave button */}
      <div className="p-4 sm:p-6 rounded-2xl border border-subtle bg-surface flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-lime/10 text-lime border border-lime/30 font-bold uppercase tracking-wider">
              {room.state}
            </span>
            <span className="text-xs font-mono text-muted">
              {room.members.length} / {room.settings.maxPlayers} Racers
            </span>
          </div>
          <h2 data-testid="lobby-room-name" className="text-2xl font-display font-extrabold text-white">
            {room.name}
          </h2>
        </div>

        {/* Room Code & Action buttons */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full md:w-auto">
          {/* Room Code Pill */}
          <div className="flex items-center rounded-xl bg-midnight border border-subtle p-1 pl-3">
            <div className="mr-2">
              <span className="text-[10px] font-mono text-muted block uppercase leading-none">Code</span>
              <span data-testid="room-code-display" className="text-base font-mono font-bold text-lime tracking-widest">
                {room.code}
              </span>
            </div>
            <button
              type="button"
              data-testid="copy-code-btn"
              onClick={copyRoomCode}
              className="px-2.5 py-1.5 rounded-lg bg-surface hover:bg-surface-elevated text-white text-xs font-mono transition-colors"
              title="Copy Room Code"
            >
              {copiedCode ? '✓ Copied' : 'Copy'}
            </button>
          </div>

          {/* Copy Invite Link */}
          <button
            type="button"
            data-testid="copy-invite-link-btn"
            onClick={copyInviteLink}
            className="px-3.5 py-2 rounded-xl border border-subtle bg-surface hover:border-lime/40 text-white text-xs font-mono transition-colors"
          >
            {copiedLink ? '✓ Link Copied' : '🔗 Invite Link'}
          </button>

          {/* Leave Room Button */}
          <button
            type="button"
            data-testid="leave-room-btn"
            disabled={disabled}
            onClick={() => {
              if (isHost) {
                setShowCloseModal(true)
              } else {
                void onLeaveRoom()
              }
            }}
            className="px-3.5 py-2 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20 text-xs font-mono transition-colors disabled:opacity-50"
          >
            Leave Paddock
          </button>
        </div>
      </div>

      {/* Host Room Closure Confirmation Modal */}
      {showCloseModal && (
        <div
          data-testid="host-close-room-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        >
          <div
            data-testid="host-close-room-modal"
            className="w-full max-w-md rounded-2xl bg-surface border border-subtle p-6 shadow-2xl relative"
          >
            <div className="flex items-center justify-between pb-4 border-b border-subtle">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-red-400 font-bold">
                  Host Authority Notice
                </span>
                <h3 className="text-xl font-display font-extrabold text-white mt-0.5">
                  Close Private Room?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCloseModal(false)}
                className="text-muted hover:text-white transition-colors"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="py-4 space-y-3">
              <p className="text-xs text-muted leading-relaxed">
                Leaving the paddock as host will immediately and permanently <span className="text-red-400 font-semibold">close this room for everyone</span>. All participants currently in the paddock will be returned to the multiplayer lobby.
              </p>
              <div className="p-3 rounded-xl bg-midnight border border-subtle text-[11px] font-mono text-muted flex items-center gap-2">
                <span className="text-amber-400">⚠️</span>
                <span>Room code <span className="text-lime font-bold">{room.code}</span> will be invalidated immediately.</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-subtle">
              <button
                type="button"
                data-testid="cancel-close-room-btn"
                onClick={() => setShowCloseModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-mono text-muted hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="confirm-close-room-btn"
                disabled={disabled}
                onClick={async () => {
                  setShowCloseModal(false)
                  await onLeaveRoom()
                }}
                className="px-4 py-2 rounded-xl text-xs font-mono font-bold bg-red-500 hover:bg-red-600 text-white transition-colors disabled:opacity-50"
              >
                Close Room for Everyone
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Starting Grid */}
      <PlayerGrid
        members={room.members}
        maxPlayers={room.settings.maxPlayers}
        currentUserId={currentUserId}
        isHostUser={isHost}
        onKickMember={onKickMember}
        disabled={disabled}
      />

      {/* Race Settings */}
      <RaceSettingsPanel
        settings={room.settings}
        isHost={isHost}
        onUpdateSettings={onUpdateSettings}
        disabled={disabled}
      />

      {/* Vehicle Livery Selector */}
      {currentMember && (
        <VehicleSelector
          currentVehicle={currentMember.vehicleId}
          onSelect={onSelectVehicle}
          disabled={disabled}
        />
      )}

      {/* Driver Ready Control */}
      <ReadyControl
        isReady={isReady}
        isAllReady={isAllReady}
        memberCount={room.members.length}
        onToggleReady={onToggleReady}
        disabled={disabled}
      />

      {/* Host Start Race Trigger (Visible when All Ready and user is Host) */}
      {isHost && (
        <div className="p-4 rounded-xl border border-lime/40 bg-lime/10 flex items-center justify-between">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-lime font-bold">
              Host Launch Control
            </div>
            <div className="text-xs text-white mt-0.5">
              {isAllReady
                ? 'All racers are ready on grid. Ready for official start!'
                : 'Waiting for all drivers to toggle ready.'}
            </div>
          </div>
          <button
            type="button"
            data-testid="start-race-btn"
            disabled={!isAllReady || disabled}
            onClick={onStartRace}
            className="px-6 py-3 rounded-xl bg-lime text-midnight font-display font-black text-sm tracking-wide hover:bg-lime/90 transition-all shadow-lg shadow-lime/20 disabled:opacity-50"
          >
            START RACE 🏎️
          </button>
        </div>
      )}
    </div>
  )
}
