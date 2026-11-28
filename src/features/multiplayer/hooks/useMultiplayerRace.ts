import { useState, useEffect, useCallback, useRef } from 'react'
import { socketClientService } from '../services/socketClient'
import type {
  RaceSnapshot,
  AuthoritativePassage,
  RaceInputOp,
  AuthoritativePlayerState,
} from '../types/race.types'

export function useMultiplayerRace(currentUserId: string) {
  const [snapshot, setSnapshot] = useState<RaceSnapshot | null>(() =>
    socketClientService.getActiveRaceSnapshot(),
  )
  const [passage, setPassage] = useState<AuthoritativePassage | null>(() =>
    socketClientService.getActivePassage(),
  )
  const [isCompleted, setIsCompleted] = useState(false)
  const [raceError, setRaceError] = useState<string | null>(null)
  const [persistenceState, setPersistenceState] = useState<{
    status: 'IDLE' | 'SAVING' | 'SAVED' | 'RETRYING' | 'FAILED'
    error?: string
    retryCount?: number
  }>({ status: 'IDLE' })

  // Local client prediction state with refs to prevent stale closure and listener thrashing
  const [localInputIndex, setLocalInputIndex] = useState(0)
  const [localStrictBlocked, setLocalStrictBlocked] = useState(false)
  const localInputIndexRef = useRef(0)
  const localStrictBlockedRef = useRef(false)
  const nextSeqNum = useRef(0)
  const inputQueue = useRef<RaceInputOp[]>([])
  const pendingUnackedOps = useRef<Map<number, RaceInputOp>>(new Map())
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const maxFlushIntervalTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const unsubCountdown = socketClientService.subscribeRaceCountdown((data) => {
      setSnapshot(data.snapshot)
      setPassage(data.passage)
      setIsCompleted(false)
      localInputIndexRef.current = 0
      localStrictBlockedRef.current = false
      setLocalInputIndex(0)
      setLocalStrictBlocked(false)
      nextSeqNum.current = 0
      inputQueue.current = []
      pendingUnackedOps.current.clear()
    })

    const unsubSnapshot = socketClientService.subscribeRaceSnapshot((newSnap) => {
      setSnapshot({ ...newSnap })
      if (newSnap.state === 'completed') {
        setIsCompleted(true)
      }

      // Reconcile client prediction with authoritative cursor
      const me = newSnap.players.find((p) => p.id === currentUserId)
      if (me) {
        if (me.isStrictBlocked) {
          // Reconcile cursor back to server validated cursor on strict error
          localInputIndexRef.current = me.validatedCursorIndex
          setLocalInputIndex(me.validatedCursorIndex)
          localStrictBlockedRef.current = true
          setLocalStrictBlocked(true)
        } else {
          localInputIndexRef.current = Math.max(localInputIndexRef.current, me.validatedCursorIndex)
          setLocalInputIndex(localInputIndexRef.current)
          localStrictBlockedRef.current = false
          setLocalStrictBlocked(false)
        }
      }
    })

    const unsubCompleted = socketClientService.subscribeRaceCompleted(() => {
      setIsCompleted(true)
    })

    const unsubRematch = socketClientService.subscribeRaceRematchReady(() => {
      setSnapshot(null)
      setPassage(null)
      setIsCompleted(false)
      setPersistenceState({ status: 'IDLE' })
      localInputIndexRef.current = 0
      localStrictBlockedRef.current = false
      setLocalInputIndex(0)
      setLocalStrictBlocked(false)
      pendingUnackedOps.current.clear()
    })

    const unsubAck = socketClientService.subscribeRaceInputAck((ack) => {
      // Clear all acknowledged operations up to acceptedSeq
      for (const [seq] of pendingUnackedOps.current) {
        if (seq <= ack.acceptedSeq) {
          pendingUnackedOps.current.delete(seq)
        }
      }
    })

    const unsubPersistence = socketClientService.subscribeRacePersistenceStatus((data) => {
      setPersistenceState({
        status: data.status,
        error: data.error,
        retryCount: data.retryCount,
      })
    })

    return () => {
      unsubCountdown()
      unsubSnapshot()
      unsubCompleted()
      unsubRematch()
      unsubAck()
      unsubPersistence()
      if (flushTimer.current) clearTimeout(flushTimer.current)
      if (maxFlushIntervalTimer.current) clearTimeout(maxFlushIntervalTimer.current)
    }
  }, [currentUserId])

  // Periodic flush of batched inputs (50ms interval or debounced 20ms)
  const flushInputs = useCallback(async () => {
    if (flushTimer.current) {
      clearTimeout(flushTimer.current)
      flushTimer.current = null
    }
    if (maxFlushIntervalTimer.current) {
      clearTimeout(maxFlushIntervalTimer.current)
      maxFlushIntervalTimer.current = null
    }

    if (!snapshot || inputQueue.current.length === 0) return

    const opsToSend = [...inputQueue.current]
    inputQueue.current = []

    for (const op of opsToSend) {
      pendingUnackedOps.current.set(op.sequenceNumber, op)
    }

    try {
      const res = await socketClientService.sendInputBatch(snapshot.raceId, opsToSend)
      if (res && typeof res.acceptedSeq === 'number') {
        for (const [seq] of pendingUnackedOps.current) {
          if (seq <= res.acceptedSeq) {
            pendingUnackedOps.current.delete(seq)
          }
        }
      }
    } catch (err) {
      console.error('Failed to dispatch input batch:', err)
    }
  }, [snapshot])

  // Local keystroke handler with immediate optimistic response
  const handleKeyInput = useCallback(
    (key: string) => {
      if (!snapshot || !passage || snapshot.state !== 'racing') return

      const me = snapshot.players.find((p) => p.id === currentUserId)
      if (me?.isFinished || me?.isDNF) return

      const seq = nextSeqNum.current++

      if (key === 'Backspace') {
        // Optimistic backspace
        if (localStrictBlockedRef.current) {
          localStrictBlockedRef.current = false
          setLocalStrictBlocked(false)
        }
        inputQueue.current.push({
          sequenceNumber: seq,
          opType: 'backspace',
          clientTimestamp: Date.now(),
        })
      } else if (key.length === 1) {
        if (localStrictBlockedRef.current) {
          // Blocked, typing character counts as mistake
          inputQueue.current.push({
            sequenceNumber: seq,
            opType: 'char',
            character: key,
            clientTimestamp: Date.now(),
          })
        } else {
          const expectedChar = passage.text[localInputIndexRef.current]
          if (key === expectedChar) {
            // Correct character optimistic advance
            localInputIndexRef.current++
            setLocalInputIndex(localInputIndexRef.current)
          } else {
            // Mistake optimistic block
            localStrictBlockedRef.current = true
            setLocalStrictBlocked(true)
          }

          inputQueue.current.push({
            sequenceNumber: seq,
            opType: 'char',
            character: key,
            clientTimestamp: Date.now(),
          })
        }
      }

      // Schedule debounced flush within 20ms, with absolute maximum delay of 50ms to prevent starvation
      if (!maxFlushIntervalTimer.current) {
        maxFlushIntervalTimer.current = setTimeout(() => {
          flushInputs()
        }, 50)
      }

      if (flushTimer.current) {
        clearTimeout(flushTimer.current)
      }
      flushTimer.current = setTimeout(() => {
        flushInputs()
      }, 20)
    },
    [snapshot, passage, currentUserId, flushInputs],
  )

  const startRace = useCallback(async (roomId: string) => {
    setRaceError(null)
    try {
      return await socketClientService.startRace(roomId)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to launch race'
      setRaceError(msg)
      throw err
    }
  }, [])

  const returnToLobby = useCallback(async () => {
    await socketClientService.returnToLobby()
    setSnapshot(null)
    setPassage(null)
  }, [])

  const myState: AuthoritativePlayerState | undefined = snapshot?.players.find(
    (p) => p.id === currentUserId,
  )

  return {
    snapshot,
    passage,
    isCompleted: isCompleted || snapshot?.state === 'completed',
    raceError,
    persistenceState,
    myState,
    localInputIndex,
    localStrictBlocked,
    handleKeyInput,
    startRace,
    returnToLobby,
  }
}
