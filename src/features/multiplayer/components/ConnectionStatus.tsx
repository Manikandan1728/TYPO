import type { ConnectionLifecycleState } from '../types/multiplayerProtocol'

interface ConnectionStatusProps {
  state: ConnectionLifecycleState
  smoothedRtt: number
  clockOffsetMs: number
  socketId?: string
  className?: string
}

export function ConnectionStatus({
  state,
  smoothedRtt,
  clockOffsetMs,
  socketId,
  className = '',
}: ConnectionStatusProps) {
  const getBadgeStyle = () => {
    switch (state) {
      case 'connected':
        return 'bg-lime/10 text-lime border-lime/30'
      case 'connecting':
      case 'reconnecting':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30'
      case 'auth_required':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30'
      case 'server_unavailable':
      case 'disconnected':
      default:
        return 'bg-red-500/10 text-red-400 border-red-500/30'
    }
  }

  const getLabel = () => {
    switch (state) {
      case 'connected':
        return 'Connected'
      case 'connecting':
        return 'Connecting...'
      case 'reconnecting':
        return 'Reconnecting...'
      case 'auth_required':
        return 'Sign-In Required'
      case 'server_unavailable':
        return 'Server Unavailable'
      case 'disconnected':
      default:
        return 'Disconnected'
    }
  }

  return (
    <div
      data-testid="connection-status-card"
      className={`p-4 rounded-xl border border-subtle bg-surface ${className}`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className={`w-3 h-3 rounded-full ${
              state === 'connected'
                ? 'bg-lime animate-pulse'
                : state === 'connecting' || state === 'reconnecting'
                  ? 'bg-amber-400 animate-ping'
                  : 'bg-red-400'
            }`}
          />
          <div>
            <div className="text-xs uppercase tracking-wider text-muted font-mono">Real-Time Networking</div>
            <div className="text-sm font-semibold text-white">{getLabel()}</div>
          </div>
        </div>

        <span
          data-testid="connection-status-badge"
          className={`px-3 py-1 text-xs font-mono font-medium rounded-full border ${getBadgeStyle()}`}
        >
          {state.toUpperCase()}
        </span>
      </div>

      {state === 'connected' && (
        <div className="mt-4 pt-4 border-t border-subtle/50 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
          <div>
            <span className="text-muted block">Round-Trip Latency:</span>
            <span data-testid="latency-value" className="text-lime font-bold text-sm">
              {smoothedRtt} ms
            </span>
          </div>
          <div>
            <span className="text-muted block">Estimated Clock Offset:</span>
            <span data-testid="clock-offset-value" className="text-white text-sm">
              {clockOffsetMs > 0 ? `+${clockOffsetMs}` : clockOffsetMs} ms
            </span>
          </div>
          {socketId && (
            <div className="col-span-2 sm:col-span-1">
              <span className="text-muted block">Socket ID:</span>
              <span className="text-muted/80 truncate block">{socketId.slice(0, 10)}...</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
