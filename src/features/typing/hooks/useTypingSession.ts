import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createInitialTypingState,
  processKeystroke,
  type TypingEngineState,
} from '../engine/typingEngine'
import { computeTypingMetrics } from '../engine/typingMetrics'
import { getPassageById, selectPassage } from '../data/passages'
import type {
  TypingPassage,
  TypingSessionConfig,
  TypingSessionResult,
  TypingSessionStatus,
  WpmSnapshot,
} from '../types/typing.types'
import {
  initializeRace,
  setCountdownStep,
  tickRace,
  updatePlayerProgress,
  type RaceEngineContext,
} from '../../racing/engine/raceEngine'
import type { RaceStateSnapshot } from '../../racing/types/race.types'
import { typingRepository } from '../services/typingRepository'

export function useTypingSession(initialConfig?: Partial<TypingSessionConfig>) {
  const [config, setConfig] = useState<TypingSessionConfig>(() => ({
    mode: initialConfig?.mode ?? 'race',
    errorPolicy: initialConfig?.mode === 'race' ? 'strict_race' : (initialConfig?.errorPolicy ?? 'practice'),
    timeLimitSeconds: initialConfig?.timeLimitSeconds ?? 60,
    wordLimitCount: initialConfig?.wordLimitCount ?? 50,
    difficulty: initialConfig?.difficulty ?? 'pro',
    passageId: initialConfig?.passageId,
    seed: initialConfig?.seed,
  }))

  const [passage, setPassage] = useState<TypingPassage>(() => {
    if (initialConfig?.passageId) {
      return getPassageById(initialConfig.passageId)
    }
    return selectPassage({ seed: initialConfig?.seed })
  })

  const [status, setStatus] = useState<TypingSessionStatus>('ready')
  const [engineState, setEngineState] = useState<TypingEngineState>(() =>
    createInitialTypingState(passage.text, config.errorPolicy)
  )

  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [wpmSnapshots, setWpmSnapshots] = useState<WpmSnapshot[]>([])
  const [sessionResult, setSessionResult] = useState<TypingSessionResult | null>(null)

  // Race Engine Context
  const raceContextRef = useRef<RaceEngineContext | null>(null)
  const [raceSnapshot, setRaceSnapshot] = useState<RaceStateSnapshot | null>(() => {
    if ((initialConfig?.mode ?? 'race') === 'race') {
      const { context } = initializeRace({
        raceId: 'race-initial',
        passageLengthChars: passage.characterCount,
        difficulty: initialConfig?.difficulty ?? 'pro',
        opponentCount: 3,
        seed: initialConfig?.seed,
      })
      return context.snapshot
    }
    return null
  })

  // Ensure raceContextRef is populated on mount for race mode
  useEffect(() => {
    if (config.mode === 'race' && !raceContextRef.current) {
      const { context } = initializeRace({
        raceId: 'race-initial',
        passageLengthChars: passage.characterCount,
        difficulty: config.difficulty ?? 'pro',
        opponentCount: 3,
        seed: config.seed,
      })
      raceContextRef.current = context
    }
  }, [config.difficulty, config.mode, config.seed, passage.characterCount])

  // Timer & Clock references
  const startTimeRef = useRef<number | null>(null)
  const lastTickTimeRef = useRef<number | null>(null)
  const animFrameRef = useRef<number | null>(null)
  const snapshotTimerRef = useRef<number | null>(null)

  // Initialize or reset session
  const resetSession = useCallback(
    (newConfig?: Partial<TypingSessionConfig>, newPassage?: TypingPassage) => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (snapshotTimerRef.current) clearInterval(snapshotTimerRef.current)

      const activeConfig: TypingSessionConfig = {
        ...config,
        ...newConfig,
        errorPolicy:
          (newConfig?.mode ?? config.mode) === 'race'
            ? 'strict_race'
            : (newConfig?.errorPolicy ?? config.errorPolicy),
      }

      const activePassage =
        newPassage ??
        (activeConfig.passageId
          ? getPassageById(activeConfig.passageId)
          : selectPassage({ seed: activeConfig.seed }))

      setConfig(activeConfig)
      setPassage(activePassage)
      setEngineState(createInitialTypingState(activePassage.text, activeConfig.errorPolicy))
      setStatus('ready')
      setElapsedSeconds(0)
      setWpmSnapshots([])
      setSessionResult(null)
      startTimeRef.current = null
      lastTickTimeRef.current = null

      // If Race mode, initialize race engine
      if (activeConfig.mode === 'race') {
        const { context } = initializeRace({
          raceId: `race-${Date.now()}`,
          passageLengthChars: activePassage.characterCount,
          difficulty: activeConfig.difficulty ?? 'pro',
          opponentCount: 3,
          seed: activeConfig.seed,
        })
        raceContextRef.current = context
        setRaceSnapshot(context.snapshot)
      } else {
        raceContextRef.current = null
        setRaceSnapshot(null)
      }
    },
    [config]
  )

  // Start race countdown sequence
  const startCountdown = useCallback(() => {
    if (config.mode !== 'race' || !raceContextRef.current) {
      setStatus('running')
      startTimeRef.current = performance.now()
      return
    }

    setStatus('countdown')
    let count = 3
    raceContextRef.current.snapshot = setCountdownStep(raceContextRef.current.snapshot, count)
    setRaceSnapshot(raceContextRef.current.snapshot)

    const interval = window.setInterval(() => {
      count -= 1
      if (!raceContextRef.current) {
        clearInterval(interval)
        return
      }

      if (count >= 0) {
        raceContextRef.current.snapshot = setCountdownStep(
          raceContextRef.current.snapshot,
          count
        )
        setRaceSnapshot({ ...raceContextRef.current.snapshot })
      }

      if (count <= 0) {
        clearInterval(interval)
        setStatus('running')
        startTimeRef.current = performance.now()
        lastTickTimeRef.current = performance.now()
      }
    }, 900)
  }, [config.mode])

  // Complete session and persist
  const completeSession = useCallback(
    (finishReason: 'completed' | 'time_expired' | 'abandoned') => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (snapshotTimerRef.current) clearInterval(snapshotTimerRef.current)

      const finalElapsed = elapsedSeconds > 0 ? elapsedSeconds : 1
      const metrics = computeTypingMetrics(engineState, finalElapsed, wpmSnapshots)

      const result: TypingSessionResult = {
        id: `typing-${Date.now()}`,
        date: new Date().toISOString(),
        config,
        passage: {
          id: passage.id,
          title: passage.title,
          author: passage.author,
          wordCount: passage.wordCount,
        },
        metrics,
        completed: finishReason === 'completed',
        finishReason,
        raceDetails:
          config.mode === 'race' && raceSnapshot
            ? {
                position: raceSnapshot.playerRank ?? 1,
                totalParticipants: raceSnapshot.participants.length,
                opponentNames: raceSnapshot.participants
                  .filter((p) => !p.isPlayer)
                  .map((p) => p.name),
              }
            : undefined,
      }

      typingRepository.saveSession(result)
      setSessionResult(result)
      setStatus(finishReason === 'completed' ? 'completed' : finishReason)
    },
    [config, elapsedSeconds, engineState, passage, raceSnapshot, wpmSnapshots]
  )

  // Simulation tick loop (runs while status === 'running')
  useEffect(() => {
    if (status !== 'running') return

    let isMounted = true

    const loop = (now: number) => {
      if (!isMounted) return

      if (startTimeRef.current === null) {
        startTimeRef.current = now
      }
      const totalElapsed = (now - startTimeRef.current) / 1000
      setElapsedSeconds(totalElapsed)

      // Time mode expiration check
      if (
        config.mode === 'time' &&
        config.timeLimitSeconds &&
        totalElapsed >= config.timeLimitSeconds
      ) {
        completeSession('time_expired')
        return
      }

      // Step race engine
      if (config.mode === 'race' && raceContextRef.current) {
        const last = lastTickTimeRef.current ?? now
        const delta = Math.min(0.1, (now - last) / 1000)
        lastTickTimeRef.current = now

        raceContextRef.current = tickRace(raceContextRef.current, delta)
        setRaceSnapshot({ ...raceContextRef.current.snapshot })
      }

      animFrameRef.current = requestAnimationFrame(loop)
    }

    animFrameRef.current = requestAnimationFrame(loop)

    // Snapshot interval for WPM sparkline
    snapshotTimerRef.current = window.setInterval(() => {
      if (!startTimeRef.current) return
      const currentElapsed = (performance.now() - startTimeRef.current) / 1000
      if (currentElapsed <= 0) return

      const currentMetrics = computeTypingMetrics(engineState, currentElapsed, wpmSnapshots)
      const snapshot: WpmSnapshot = {
        timestamp: Date.now(),
        elapsedSeconds: Math.round(currentElapsed * 10) / 10,
        grossWpm: currentMetrics.grossWpm,
        correctWpm: currentMetrics.correctWpm,
        rawErrors: currentMetrics.incorrectCharacters,
      }
      setWpmSnapshots((prev) => [...prev, snapshot])
    }, 1000)

    return () => {
      isMounted = false
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (snapshotTimerRef.current) clearInterval(snapshotTimerRef.current)
    }
  }, [completeSession, config, engineState, status, wpmSnapshots])

  // Handle keystroke input
  const handleKey = useCallback(
    (key: string) => {
      // If waiting or ready, start session on first valid printable key
      if (status === 'ready') {
        if (config.mode === 'race') {
          startCountdown()
          return
        } else {
          setStatus('running')
          startTimeRef.current = performance.now()
        }
      }

      if (status !== 'running') {
        return
      }

      const now = performance.now()
      const nextState = processKeystroke(engineState, key, now)
      setEngineState(nextState)

      // Update race engine with player progress
      if (config.mode === 'race' && raceContextRef.current) {
        const currentElapsed = startTimeRef.current
          ? (now - startTimeRef.current) / 1000
          : 0.1
        const playerProgress =
          passage.characterCount > 0
            ? nextState.cursorIndex / passage.characterCount
            : 0
        const playerMetrics = computeTypingMetrics(nextState, currentElapsed)

        raceContextRef.current = updatePlayerProgress(
          raceContextRef.current,
          playerProgress,
          playerMetrics.correctWpm,
          currentElapsed
        )
        setRaceSnapshot({ ...raceContextRef.current.snapshot })
      }

      // Check if passage complete
      if (nextState.isComplete) {
        completeSession('completed')
      }
    },
    [
      completeSession,
      config.mode,
      engineState,
      passage.characterCount,
      startCountdown,
      status,
    ]
  )

  return {
    status,
    config,
    passage,
    engineState,
    elapsedSeconds,
    wpmSnapshots,
    raceSnapshot,
    sessionResult,
    handleKey,
    resetSession,
    startCountdown,
    setConfig,
  }
}
