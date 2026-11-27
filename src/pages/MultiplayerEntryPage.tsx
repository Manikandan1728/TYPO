import { Link } from 'react-router-dom'
import { useAuth } from '../features/auth/hooks/useAuth'
import { useMultiplayerConnection } from '../features/multiplayer/hooks/useMultiplayerConnection'
import { ConnectionStatus } from '../features/multiplayer/components/ConnectionStatus'
import { MULTIPLAYER_PROTOCOL_VERSION } from '../features/multiplayer/types/multiplayerProtocol'

export function MultiplayerEntryPage() {
  const { user, profile } = useAuth()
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

  return (
    <div className="min-h-screen bg-midnight text-white flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto w-full">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-xs font-mono text-muted mb-2">
            <Link to="/" className="hover:text-white transition-colors">
              Wordpace
            </Link>
            <span>/</span>
            <span className="text-lime">Multiplayer Arena</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-white">
            Real-Time Racing Network
          </h1>
          <p className="mt-2 text-sm sm:text-base text-muted max-w-2xl">
            Live multiplayer networking powered by WebSocket low-latency synchronization and authoritative server timekeeping.
          </p>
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
          /* Authenticated Player Status Card */
          <div className="mb-8">
            <div className="p-4 rounded-xl border border-subtle bg-surface-elevated mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-lime/20 border border-lime/40 flex items-center justify-center font-bold text-lime">
                  {profile?.avatar ? profile.avatar.slice(0, 2).toUpperCase() : user?.email?.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="text-xs text-muted font-mono">Authenticated Racer</div>
                  <div className="font-semibold text-white">{profile?.displayName || user?.email}</div>
                </div>
              </div>
              <div className="text-xs font-mono text-muted text-right">
                <div>Protocol v{MULTIPLAYER_PROTOCOL_VERSION}</div>
                <div className="text-lime">Authoritative Synced</div>
              </div>
            </div>

            {/* Connection Status Interface */}
            <ConnectionStatus
              state={state}
              smoothedRtt={smoothedRtt}
              clockOffsetMs={clockOffsetMs}
              socketId={readyPayload?.socketId}
            />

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
          <div className="text-lime uppercase tracking-widest font-bold">Phase 6.1 Networking Foundation</div>
          <p className="text-muted leading-relaxed">
            Wordpace utilizes an authoritative single-server Socket.IO architecture. Connections are secured with cryptographically verified HttpOnly session cookies. Round-trip ping telemetry measures real packet latency and server clock offset.
          </p>
          <div className="pt-2 border-t border-subtle/40 grid grid-cols-1 sm:grid-cols-2 gap-2 text-muted/80">
            <div>✓ Authenticated Session Handshake</div>
            <div>✓ Zero-Database-Query Telemetry</div>
            <div>✓ Instant Invalidation on Logout</div>
            <div>✓ Bounded Strict Mode Connection Pool</div>
          </div>
        </div>
      </div>
    </div>
  )
}
