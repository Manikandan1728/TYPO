import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../features/auth/hooks/useAuth'
import { useMultiplayerConnection } from '../features/multiplayer/hooks/useMultiplayerConnection'
import { useMultiplayerRoom } from '../features/multiplayer/hooks/useMultiplayerRoom'
import { useMultiplayerRace } from '../features/multiplayer/hooks/useMultiplayerRace'
import { ConnectionStatus } from '../features/multiplayer/components/ConnectionStatus'
import { MultiplayerLobby } from '../features/multiplayer/components/MultiplayerLobby'
import { CreateRoomDialog } from '../features/multiplayer/components/CreateRoomDialog'
import { JoinRoomDialog } from '../features/multiplayer/components/JoinRoomDialog'
import { RaceCountdown } from '../features/multiplayer/components/RaceCountdown'
import { MultiplayerTypingPanel } from '../features/multiplayer/components/MultiplayerTypingPanel'
import { LiveRaceStandings } from '../features/multiplayer/components/LiveRaceStandings'
import { MultiplayerRaceResults } from '../features/multiplayer/components/MultiplayerRaceResults'
import { MultiplayerRaceRenderer3D } from '../features/multiplayer/components/MultiplayerRaceRenderer3D'
import { OnlineFriendsPanel } from '../features/multiplayer/components/OnlineFriendsPanel'
import { IncomingInvitationDialog } from '../features/multiplayer/components/IncomingInvitationDialog'
import { NotificationCenter } from '../features/multiplayer/components/NotificationCenter'
import { QuickRaceSearching } from '../features/multiplayer/components/QuickRaceSearching'
import { MatchFoundDialog } from '../features/multiplayer/components/MatchFoundDialog'
import { useSocialMultiplayer } from '../features/multiplayer/hooks/useSocialMultiplayer'

export function MultiplayerEntryPage() {
  const { user, profile } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const joinParam = searchParams.get('join')

  const {
    state,
    readyPayload,
    smoothedRtt,
    clockOffsetMs,
    lastError,
    lastRevocation,
    reconnect,
    disconnect,
    isGuest,
  } = useMultiplayerConnection(true)

  const {
    snapshot,
    roomError,
    isOperating,
    clearError,
    createRoom,
    joinRoom,
    setReady,
    selectVehicle,
    updateSettings,
    kickMember,
    leaveRoom,
  } = useMultiplayerRoom()

  const {
    snapshot: raceSnapshot,
    passage: racePassage,
    isCompleted: isRaceCompleted,
    raceError,
    persistenceState,
    myState: myRaceState,
    localInputIndex,
    localStrictBlocked,
    handleKeyInput,
    startRace,
    returnToLobby,
  } = useMultiplayerRace(user?.id || '')

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showJoinModal, setShowJoinModal] = useState(false)
  const [initialJoinCode, setInitialJoinCode] = useState('')
  const [showNotifications, setShowNotifications] = useState(false)

  const {
    friendsPresence,
    incomingInvitation,
    notifications,
    unreadNotificationCount,
    isSearching,
    searchStartedAt,
    activeOffer,
    sendInvitation,
    respondInvitation,
    joinQuickRace,
    cancelQuickRace,
    respondMatchOffer,
    markNotificationRead,
    markAllNotificationsRead,
  } = useSocialMultiplayer()

  // Handle invitation link ?join=CODE
  useEffect(() => {
    if (joinParam && !snapshot && state === 'connected') {
      const timer = setTimeout(() => {
        setInitialJoinCode(joinParam.toUpperCase().trim())
        setShowJoinModal(true)
        // Clean query parameter from URL
        searchParams.delete('join')
        setSearchParams(searchParams, { replace: true })
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [joinParam, snapshot, state, searchParams, setSearchParams])

  return (
    <div className="min-h-screen bg-midnight text-white flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto w-full">
        {/* Header */}
        <div className="mb-8 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-muted mb-2">
              <Link to="/" className="hover:text-white transition-colors">
                TYPO
              </Link>
              <span>/</span>
              <span className="text-lime">Multiplayer Paddock</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-white">
              Real-Time Racing Network
            </h1>
            <p className="mt-2 text-sm sm:text-base text-muted max-w-2xl">
              Public matchmaking, private lobbies, and live presence for Grand Prix typing races.
            </p>
          </div>

          {/* Notification Bell */}
          <div className="relative">
            <button
              data-testid="notifications-bell-btn"
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2.5 rounded-xl bg-surface border border-subtle hover:border-lime/40 text-zinc-300 hover:text-white transition"
              title="Notifications"
            >
              🔔
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-lime text-midnight font-bold text-[10px] flex items-center justify-center border-2 border-midnight">
                  {unreadNotificationCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <NotificationCenter
                notifications={notifications}
                unreadCount={unreadNotificationCount}
                onMarkRead={markNotificationRead}
                onMarkAllRead={markAllNotificationsRead}
                onClose={() => setShowNotifications(false)}
              />
            )}
          </div>
        </div>

        {/* Guest Warning / CTA */}
        {isGuest ? (
          <div data-testid="guest-barrier-card" className="p-6 rounded-2xl border border-subtle bg-surface mb-8">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-lime/10 text-lime font-mono text-lg font-bold">
                🔒
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Sign In Required for Multiplayer</h3>
                <p className="text-sm text-muted mt-1">
                  Multiplayer races require an authenticated account to protect race integrity, maintain ratings, and enforce fair matchmaking. Solo practice remains available without an account.
                </p>
                <div className="mt-5 flex flex-wrap gap-4">
                  <Link
                    to="/login?redirect=/multiplayer"
                    data-testid="sign-in-btn"
                    className="px-5 py-2.5 rounded-lg bg-lime text-midnight font-bold text-sm hover:bg-lime/90 transition-colors shadow-sm"
                  >
                    Sign In to Account
                  </Link>
                  <Link
                    to="/register?redirect=/multiplayer"
                    className="px-5 py-2.5 rounded-lg border border-subtle bg-surface-elevated text-white font-medium text-sm hover:border-muted/50 transition-colors"
                  >
                    Create Account
                  </Link>
                  <Link
                    to="/arena"
                    className="px-5 py-2.5 rounded-lg text-muted hover:text-white font-mono text-sm transition-colors flex items-center gap-1"
                  >
                    Continue Solo Practice →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Authenticated Experience */
          <div className="space-y-6 mb-8">
            {/* Top Bar Driver Card */}
            <div className="p-4 rounded-xl border border-subtle bg-surface-elevated flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-lime/20 border border-lime/40 flex items-center justify-center font-bold text-lime">
                  {profile?.avatar ? profile.avatar.slice(0, 2).toUpperCase() : user?.email?.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="text-xs text-muted font-mono">Authenticated Racer</div>
                  <div className="font-semibold text-white">{profile?.displayName || user?.email}</div>
                </div>
              </div>
              <div className="text-xs font-mono text-right">
                <div className="text-lime flex items-center justify-end gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-lime animate-pulse"></span>
                  Live Circuit Online
                </div>
                <div className="text-[11px] text-muted">Ready for Grand Prix</div>
              </div>
            </div>

            {/* Error / Notice Banners */}
            {(roomError || raceError) && (
              <div
                data-testid="room-error-banner"
                className={`p-4 rounded-xl border text-xs font-mono flex items-center justify-between ${
                  (roomError || '').includes('closed')
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                    : 'border-red-500/30 bg-red-500/10 text-red-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span>{(roomError || '').includes('closed') ? 'ℹ️' : '⚠️'}</span>
                  <span>{roomError || raceError}</span>
                </div>
                <button
                  type="button"
                  onClick={clearError}
                  className="hover:text-white font-bold ml-4"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Live Race View */}
            {raceSnapshot && racePassage ? (
              <div className="space-y-6">
                {/* Synchronized Countdown Overlay */}
                {raceSnapshot.state === 'countdown' && (
                  <RaceCountdown
                    officialStartAt={raceSnapshot.officialStartAt}
                    serverTime={raceSnapshot.serverTime}
                  />
                )}

                {/* Final Results or Live Race Controls */}
                {isRaceCompleted ? (
                  <MultiplayerRaceResults
                    players={raceSnapshot.players}
                    currentUserId={user?.id || ''}
                    persistenceState={persistenceState}
                    onReturnToLobby={returnToLobby}
                  />
                ) : (
                  <>
                    <MultiplayerRaceRenderer3D
                      snapshot={raceSnapshot}
                      localPlayerId={user?.id || ''}
                      isStrictBlocked={localStrictBlocked}
                    />

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="lg:col-span-2">
                        <MultiplayerTypingPanel
                          passage={racePassage}
                          cursorIndex={localInputIndex}
                          isBlocked={localStrictBlocked}
                          isFinished={myRaceState?.isFinished || false}
                          disabled={raceSnapshot.state !== 'racing'}
                          onKeyInput={handleKeyInput}
                        />
                      </div>
                      <div className="lg:col-span-1">
                        <LiveRaceStandings
                          players={raceSnapshot.players}
                          currentUserId={user?.id || ''}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : snapshot ? (
              /* If In A Room: Render Multiplayer Lobby */
              <MultiplayerLobby
                room={snapshot}
                currentUserId={user?.id || ''}
                onToggleReady={async (isReady) => {
                  await setReady(isReady)
                }}
                onSelectVehicle={async (vehicleId) => {
                  await selectVehicle(vehicleId)
                }}
                onUpdateSettings={async (settings) => {
                  await updateSettings(settings)
                }}
                onKickMember={async (targetUserId) => {
                  await kickMember(targetUserId)
                }}
                onLeaveRoom={leaveRoom}
                onStartRace={async () => {
                  await startRace(snapshot.id)
                }}
                disabled={isOperating || state !== 'connected'}
              />
            ) : isSearching ? (
              <div className="flex justify-center py-12">
                <QuickRaceSearching startedAt={searchStartedAt} onCancel={cancelQuickRace} />
              </div>
            ) : (
              /* If Not In A Room: Render Room Hub / Actions */
              <div className="space-y-6">
                <div className="p-6 rounded-2xl border border-subtle bg-surface space-y-6">
                  <div>
                    <h2 className="text-xl font-display font-bold text-white">Grand Prix Paddock & Matchmaking</h2>
                    <p className="text-xs sm:text-sm text-muted mt-1">
                      Jump into a casual public race or organize a custom private grid with your friends.
                    </p>
                  </div>

                  {/* 3 Entry Points: Quick Race, Create Room, Join Room */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* 1. Quick Race */}
                    <div className="p-5 rounded-xl border border-lime-500/30 bg-midnight flex flex-col justify-between">
                      <div>
                        <div className="text-xs font-mono text-lime font-bold uppercase tracking-wider mb-1">
                          Casual Queue
                        </div>
                        <h3 className="text-lg font-display font-bold text-white">Quick Race</h3>
                        <p className="text-xs text-muted mt-1">
                          Automatically match with 2 to 6 drivers based on your typing speed.
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="quick-race-btn"
                        disabled={state !== 'connected' || isOperating}
                        onClick={() => joinQuickRace()}
                        className="mt-5 w-full py-2.5 rounded-lg bg-lime text-midnight font-display font-bold text-sm hover:bg-lime/90 transition-colors disabled:opacity-50"
                      >
                        ⚡ Find Match
                      </button>
                    </div>

                    {/* 2. Create Private Room */}
                    <div className="p-5 rounded-xl border border-subtle bg-midnight flex flex-col justify-between">
                      <div>
                        <div className="text-xs font-mono text-purple-400 font-bold uppercase tracking-wider mb-1">
                          Private Grid
                        </div>
                        <h3 className="text-lg font-display font-bold text-white">Host Custom Room</h3>
                        <p className="text-xs text-muted mt-1">
                          Configure track passage, difficulty, and invite friends.
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="create-room-btn"
                        disabled={state !== 'connected' || isOperating}
                        onClick={() => setShowCreateModal(true)}
                        className="mt-5 w-full py-2.5 rounded-lg border border-subtle bg-surface-elevated text-white font-display font-bold text-sm hover:border-lime/40 transition-colors disabled:opacity-50"
                      >
                        + Create Room
                      </button>
                    </div>

                    {/* 3. Join with Code */}
                    <div className="p-5 rounded-xl border border-subtle bg-midnight flex flex-col justify-between">
                      <div>
                        <div className="text-xs font-mono text-cyan-400 font-bold uppercase tracking-wider mb-1">
                          Enter Passcode
                        </div>
                        <h3 className="text-lg font-display font-bold text-white">Join with Code</h3>
                        <p className="text-xs text-muted mt-1">
                          Got an invite from a friend? Enter their 6-character room code.
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="join-room-btn"
                        disabled={state !== 'connected' || isOperating}
                        onClick={() => {
                          setInitialJoinCode('')
                          setShowJoinModal(true)
                        }}
                        className="mt-5 w-full py-2.5 rounded-lg border border-subtle bg-surface-elevated text-white font-display font-bold text-sm hover:border-lime/40 transition-colors disabled:opacity-50"
                      >
                        Enter Code →
                      </button>
                    </div>
                  </div>

                  {/* Live Socket Telemetry */}
                  <div className="pt-4 border-t border-subtle">
                    <div className="text-xs font-mono text-muted mb-2">Live Socket Telemetry</div>
                    <ConnectionStatus
                      state={state}
                      smoothedRtt={smoothedRtt}
                      clockOffsetMs={clockOffsetMs}
                      socketId={readyPayload?.socketId}
                    />
                  </div>
                </div>

                {/* Online Friends Section */}
                <OnlineFriendsPanel
                  friends={friendsPresence}
                  onInvite={sendInvitation}
                  currentRoomId={snapshot ? (snapshot as any).id : undefined}
                />
              </div>
            )}

            {/* Actions & Diagnostic Controls */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  data-testid="reconnect-btn"
                  onClick={reconnect}
                  disabled={state === 'connecting'}
                  className="px-4 py-2 text-xs font-mono font-medium rounded-lg border border-subtle bg-surface hover:border-lime/40 text-white transition-colors disabled:opacity-50"
                >
                  ⚡ Reconnect Socket
                </button>
                <button
                  type="button"
                  data-testid="disconnect-btn"
                  onClick={disconnect}
                  disabled={state === 'disconnected'}
                  className="px-4 py-2 text-xs font-mono font-medium rounded-lg border border-subtle bg-surface hover:border-red-400/40 text-muted hover:text-red-400 transition-colors disabled:opacity-50"
                >
                  Disconnect
                </button>
              </div>

              <Link
                to="/arena"
                className="text-xs font-mono text-muted hover:text-lime transition-colors"
              >
                Return to Single-Player Arena →
              </Link>
            </div>
          </div>
        )}

        {/* Error / Revocation Alerts */}
        {lastRevocation && (
          <div
            data-testid="revocation-banner"
            className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 text-xs font-mono mb-6"
          >
            <strong>Session Revoked ({lastRevocation.reason}):</strong> {lastRevocation.message}
          </div>
        )}

        {lastError && (
          <div
            data-testid="error-banner"
            className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 text-xs font-mono mb-6"
          >
            <strong>Connection Error ({lastError.code}):</strong> {lastError.message}
          </div>
        )}

        {/* Honest Architecture & Roadmap Disclosure */}
        <div className="p-6 rounded-2xl border border-subtle bg-surface/60 text-xs font-mono space-y-3">
          <div className="text-lime uppercase tracking-widest font-bold">Private Multiplayer Lobby</div>
          <p className="text-muted leading-relaxed">
            TYPO utilizes an authoritative single-server Socket.IO architecture. Connections are secured with cryptographically verified HttpOnly session cookies. Lobbies feature collision-resistant room codes, dynamic host migration, 30s network reconnect grace periods, and synchronized player readiness.
          </p>
          <div className="pt-2 border-t border-subtle/40 grid grid-cols-1 sm:grid-cols-2 gap-2 text-muted/80">
            <div>✓ Collision-Resistant 6-Char Codes</div>
            <div>✓ Synchronized Readiness & Settings</div>
            <div>✓ 30s Disconnect Grace Period</div>
            <div>✓ Instant In-Memory State Updates</div>
          </div>
        </div>
      </div>

      {/* Dialogs */}
      <CreateRoomDialog
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={async (params) => {
          await createRoom(params)
        }}
      />

      <JoinRoomDialog
        isOpen={showJoinModal}
        initialCode={initialJoinCode}
        onClose={() => setShowJoinModal(false)}
        onJoin={async (code) => {
          await joinRoom(code)
        }}
      />

      {/* Incoming Race Invitation Dialog */}
      <IncomingInvitationDialog
        invitation={incomingInvitation}
        onAccept={async (invId) => {
          const res = await respondInvitation(invId, 'accept')
          if (res.success && incomingInvitation) {
            await joinRoom(incomingInvitation.roomCode)
          }
        }}
        onDecline={(invId) => {
          respondInvitation(invId, 'decline')
        }}
      />

      {/* Match Found Dialog */}
      {activeOffer && (
        <MatchFoundDialog
          offer={activeOffer}
          currentUserId={user?.id || ''}
          onAccept={(offerId) => {
            respondMatchOffer(offerId, true)
          }}
          onDecline={(offerId) => {
            respondMatchOffer(offerId, false)
          }}
        />
      )}
    </div>
  )
}
