import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import {
  socketClientService,
  type LatencySample,
} from '../services/socketClient'
import type {
  ConnectionLifecycleState,
  ConnectionReadyPayload,
  ConnectionRevokedPayload,
  SocketErrorPayload,
} from '../types/multiplayerProtocol'

export interface UseMultiplayerConnectionResult {
  state: ConnectionLifecycleState
  readyPayload: ConnectionReadyPayload | null
  lastSample: LatencySample | null
  smoothedRtt: number
  clockOffsetMs: number
  lastError: SocketErrorPayload | null
  lastRevocation: ConnectionRevokedPayload | null
  reconnect: () => void
  disconnect: () => void
  isGuest: boolean
}

/**
 * Hook for consuming real-time multiplayer networking in React components.
 * Manages connection lifecycle tied to authentication and cleanly handles React Strict Mode.
 */
export function useMultiplayerConnection(autoConnect: boolean = true): UseMultiplayerConnectionResult {
  const { user, isAuthenticated } = useAuth()
  const [connectionState, setConnectionState] = useState<ConnectionLifecycleState>(() => socketClientService.getState())
  const [readyPayload, setReadyPayload] = useState<ConnectionReadyPayload | null>(() => socketClientService.getReadyPayload())
  const [lastSample, setLastSample] = useState<LatencySample | null>(null)
  const [smoothedRtt, setSmoothedRtt] = useState<number>(() => socketClientService.getSmoothedRtt())
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(() => socketClientService.getEstimatedClockOffset())
  const [lastError, setLastError] = useState<SocketErrorPayload | null>(null)
  const [lastRevocation, setLastRevocation] = useState<ConnectionRevokedPayload | null>(null)

  const isGuest = !isAuthenticated || !user

  // Handle connection establishment & lifecycle subscriptions
  useEffect(() => {
    const unsubState = socketClientService.subscribeState((newState) => {
      setConnectionState(newState)
      if (newState === 'connected') {
        setReadyPayload(socketClientService.getReadyPayload())
      }
    })

    const unsubLatency = socketClientService.subscribeLatency((sample, rtt) => {
      setLastSample(sample)
      setSmoothedRtt(rtt)
      setClockOffsetMs(socketClientService.getEstimatedClockOffset())
    })

    const unsubError = socketClientService.subscribeError((err) => {
      setLastError(err)
    })

    const unsubRevocation = socketClientService.subscribeRevocation((rev) => {
      setLastRevocation(rev)
    })

    // Auto-connect if user is authenticated and autoConnect is true
    if (autoConnect && isAuthenticated && user) {
      socketClientService.connect(user.id)
    } else if (isGuest) {
      // Disconnect if user is guest or logged out
      socketClientService.disconnect('GUEST_DISCONNECTED')
    }

    return () => {
      unsubState()
      unsubLatency()
      unsubError()
      unsubRevocation()
    }
  }, [autoConnect, isAuthenticated, user, isGuest])

  const reconnect = useCallback(() => {
    if (user) {
      setLastError(null)
      socketClientService.connect(user.id)
    }
  }, [user])

  const disconnect = useCallback(() => {
    socketClientService.disconnect('USER_ACTION')
  }, [])

  return {
    state: isGuest ? 'auth_required' : connectionState,
    readyPayload,
    lastSample,
    smoothedRtt,
    clockOffsetMs,
    lastError,
    lastRevocation,
    reconnect,
    disconnect,
    isGuest,
  }
}
