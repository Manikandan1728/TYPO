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
  const countdownIntervalRef = useRef<number | null>(null)

  const engineStateRef = useRef(engineState)
  engineStateRef.current = engineState
  const raceSnapshotRef = useRef(raceSnapshot)
  raceSnapshotRef.current = raceSnapshot
  const elapsedSecondsRef = useRef(elapsedSeconds)
  elapsedSecondsRef.current = elapsedSeconds
  const wpmSnapshotsRef = useRef(wpmSnapshots)
  wpmSnapshotsRef.current = wpmSnapshots
  const passageRef = useRef(passage)
  passageRef.current = passage
  const configRef = useRef(config)
  configRef.current = config

  useEffect(() => {
    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current)
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (snapshotTimerRef.current) clearInterval(snapshotTimerRef.current)
    }
  }, [])

  // Initialize or reset session
  const resetSession = useCallback(
    (newConfig?: Partial<TypingSessionConfig>, newPassage?: TypingPassage) => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (snapshotTimerRef.current) clearInterval(snapshotTimerRef.current)
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current)
        countdownIntervalRef.current = null
      }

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
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current)
      countdownIntervalRef.current = null
    }

    if (config.mode !== 'race' || !raceContextRef.current) {
      setStatus('running')
      startTimeRef.current = performance.now()
      return
    }

    setStatus('countdown')
    let count = 3
    raceContextRef.current.snapshot = setCountdownStep(raceContextRef.current.snapshot, count)
    setRaceSnapshot(raceContextRef.current.snapshot)

    countdownIntervalRef.current = window.setInterval(() => {
      count -= 1
      if (!raceContextRef.current) {
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current)
          countdownIntervalRef.current = null
        }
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
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current)
          countdownIntervalRef.current = null
        }
        setStatus('running')
        startTimeRef.current = performance.now()
        lastTickTimeRef.current = performance.now()
      }
    }, 900)
  }, [config.mode])

  // Complete session and persist
  const completeSession = useCallback(
    (
      finishReason: 'completed' | 'time_expired' | 'abandoned',
      finalEngineState?: TypingEngineState,
      finalRaceSnapshot?: RaceStateSnapshot | null,
    ) => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (snapshotTimerRef.current) clearInterval(snapshotTimerRef.current)

      const activeConfig = configRef.current
      const activePassage = passageRef.current
      const activeEngine = finalEngineState ?? engineStateRef.current
      const activeRace = finalRaceSnapshot !== undefined ? finalRaceSnapshot : raceSnapshotRef.current
      const activeSnapshots = wpmSnapshotsRef.current

      const measuredElapsed = startTimeRef.current
        ? (performance.now() - startTimeRef.current) / 1000
        : elapsedSecondsRef.current
      const finalElapsed = measuredElapsed > 0 ? measuredElapsed : 1
      const metrics = computeTypingMetrics(activeEngine, finalElapsed, activeSnapshots)

      const result: TypingSessionResult = {
        id: `typing-${Date.now()}`,
        date: new Date().toISOString(),
        config: activeConfig,
        passage: {
          id: activePassage.id,
          title: activePassage.title,
          author: activePassage.author,
          wordCount: activePassage.wordCount,
        },
        metrics,
        completed: finishReason === 'completed',
        finishReason,
        raceDetails:
          activeConfig.mode === 'race' && activeRace
            ? {
                position: activeRace.playerRank ?? 1,
                totalParticipants: activeRace.participants.length,
                opponentNames: activeRace.participants
                  .filter((p) => !p.isPlayer)
                  .map((p) => p.name),
              }
            : undefined,
      }

      typingRepository.saveSession(result)
      setSessionResult(result)
      setStatus(finishReason === 'completed' ? 'completed' : finishReason)
    },
    []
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
      elapsedSecondsRef.current = totalElapsed
      setElapsedSeconds(totalElapsed)

      const activeConfig = configRef.current
      // Time mode expiration check
      if (
        activeConfig.mode === 'time' &&
        activeConfig.timeLimitSeconds &&
        totalElapsed >= activeConfig.timeLimitSeconds
      ) {
        completeSession('time_expired')
        return
      }

      // Step race engine
      if (activeConfig.mode === 'race' && raceContextRef.current) {
        const last = lastTickTimeRef.current ?? now
        const delta = Math.min(0.1, (now - last) / 1000)
        lastTickTimeRef.current = now

        raceContextRef.current = tickRace(raceContextRef.current, delta)
        raceSnapshotRef.current = { ...raceContextRef.current.snapshot }
        setRaceSnapshot(raceSnapshotRef.current)
      }

      animFrameRef.current = requestAnimationFrame(loop)
    }

    animFrameRef.current = requestAnimationFrame(loop)

    // Snapshot interval for WPM sparkline
    snapshotTimerRef.current = window.setInterval(() => {
      if (!startTimeRef.current) return
      const currentElapsed = (performance.now() - startTimeRef.current) / 1000
      if (currentElapsed <= 0) return

      const currentMetrics = computeTypingMetrics(
        engineStateRef.current,
        currentElapsed,
        wpmSnapshotsRef.current,
      )
      const snapshot: WpmSnapshot = {
        timestamp: Date.now(),
        elapsedSeconds: Math.round(currentElapsed * 10) / 10,
        grossWpm: currentMetrics.grossWpm,
        correctWpm: currentMetrics.correctWpm,
        rawErrors: currentMetrics.incorrectCharacters,
      }
      setWpmSnapshots((prev) => {
        const next = [...prev, snapshot]
        wpmSnapshotsRef.current = next
        return next
      })
    }, 1000)

    return () => {
      isMounted = false
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (snapshotTimerRef.current) clearInterval(snapshotTimerRef.current)
    }
  }, [completeSession, status])

  // Handle keystroke input
  const handleKey = useCallback(
    (key: string) => {
      let activeStatus = status

      // If waiting or ready, start session on first valid printable key
      if (activeStatus === 'ready') {
        if (key.length !== 1) {
          return
        }
        if (config.mode === 'race') {
          startCountdown()
          return
        } else {
          activeStatus = 'running'
          setStatus('running')
          startTimeRef.current = performance.now()
        }
      }

      if (activeStatus !== 'running') {
        return
      }

      const now = performance.now()
      const nextState = processKeystroke(engineStateRef.current, key, now)
      engineStateRef.current = nextState
      setEngineState(nextState)

      let latestRaceSnap = raceSnapshotRef.current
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
        latestRaceSnap = { ...raceContextRef.current.snapshot }
        raceSnapshotRef.current = latestRaceSnap
        setRaceSnapshot(latestRaceSnap)
      }

      // Check if passage complete
      if (nextState.isComplete) {
        completeSession('completed', nextState, latestRaceSnap)
      }
    },
    [
      completeSession,
      config.mode,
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
