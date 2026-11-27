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

  // Local client prediction state
  const [localInputIndex, setLocalInputIndex] = useState(0)
  const [localStrictBlocked, setLocalStrictBlocked] = useState(false)
  const nextSeqNum = useRef(0)
  const inputQueue = useRef<RaceInputOp[]>([])
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const unsubCountdown = socketClientService.subscribeRaceCountdown((data) => {
      setSnapshot(data.snapshot)
      setPassage(data.passage)
      setIsCompleted(false)
      setLocalInputIndex(0)
      setLocalStrictBlocked(false)
      nextSeqNum.current = 0
      inputQueue.current = []
    })

    const unsubSnapshot = socketClientService.subscribeRaceSnapshot((newSnap) => {
      setSnapshot({ ...newSnap })
      if (newSnap.state === 'completed') {
        setIsCompleted(true)
      }
      // Reconcile client prediction with authoritative cursor
      const me = newSnap.players.find((p) => p.id === currentUserId)
      if (me) {
        // If server authoritative cursor is ahead or blocked state differs, align local state
        setLocalInputIndex((prev) => Math.max(prev, me.validatedCursorIndex))
        setLocalStrictBlocked(me.isStrictBlocked)
      }
    })

    const unsubCompleted = socketClientService.subscribeRaceCompleted(() => {
      setIsCompleted(true)
    })

    const unsubRematch = socketClientService.subscribeRaceRematchReady(() => {
      setSnapshot(null)
      setPassage(null)
      setIsCompleted(false)
      setLocalInputIndex(0)
      setLocalStrictBlocked(false)
    })

    return () => {
      unsubCountdown()
      unsubSnapshot()
      unsubCompleted()
      unsubRematch()
    }
  }, [currentUserId])

  // Periodic flush of batched inputs (50ms interval)
  const flushInputs = useCallback(async () => {
    if (!snapshot || inputQueue.current.length === 0) return

    const opsToSend = [...inputQueue.current]
    inputQueue.current = []

    try {
      await socketClientService.sendInputBatch(snapshot.raceId, opsToSend)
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
        if (localStrictBlocked) {
          setLocalStrictBlocked(false)
        }
        inputQueue.current.push({
          sequenceNumber: seq,
          opType: 'backspace',
          clientTimestamp: Date.now(),
        })
      } else if (key.length === 1) {
        if (localStrictBlocked) {
          // Blocked, typing character counts as mistake
          inputQueue.current.push({
            sequenceNumber: seq,
            opType: 'char',
            character: key,
            clientTimestamp: Date.now(),
          })
        } else {
          const expectedChar = passage.text[localInputIndex]
          if (key === expectedChar) {
            // Correct character optimistic advance
            setLocalInputIndex((prev) => prev + 1)
          } else {
            // Mistake optimistic block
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

      // Schedule debounced flush immediately or within 20ms
      if (flushTimer.current) {
        clearTimeout(flushTimer.current)
      }
      flushTimer.current = setTimeout(() => {
        flushTimer.current = null
        flushInputs()
      }, 20)
    },
    [snapshot, passage, currentUserId, localStrictBlocked, localInputIndex, flushInputs],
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
    myState,
    localInputIndex,
    localStrictBlocked,
    handleKeyInput,
    startRace,
    returnToLobby,
  }
}
