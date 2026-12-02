import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import type {
  SessionConfig,
  EssayTopic,
  SessionState,
  WritingDraft,
  CompletedSession,
  EditorFontSize,
} from '../types/writing.types'
import { DEFAULT_WORD_TARGETS, DURATION_SECONDS } from '../types/writing.types'
import { WritingTimer } from '../engine/timerEngine'
import { useWritingMetrics } from './useWritingMetrics'
import { useDraftAutosave } from './useDraftAutosave'
import { localWritingRepository } from '../services/writingRepository'
import { localTopicProvider } from '../services/localTopicProvider'
import { canTransition, canPause, canResume } from '../engine/sessionEngine'

export function useWritingSession() {
  const [config, setConfig] = useState<SessionConfig>({
    category: 'general',
    difficulty: 'intermediate',
    durationOption: '15m',
    durationSeconds: DURATION_SECONDS['15m'],
    wordTarget: DEFAULT_WORD_TARGETS.intermediate,
    strictMode: false,
    spellcheck: true,
  })

  const [topic, setTopic] = useState<EssayTopic | null>(null)
  const [content, setContent] = useState<string>('')
  const [state, setState] = useState<SessionState>('idle')
  const [fontSize, setFontSize] = useState<EditorFontSize>('base')
  const [focusMode, setFocusMode] = useState(false)
  const [sessionId, setSessionId] = useState<string>(() => `ws-${Date.now()}`)
  const [completedSession, setCompletedSession] = useState<CompletedSession | null>(null)
  const [timerSnapshot, setTimerSnapshot] = useState({
    totalElapsedSeconds: 0,
    activeWritingSeconds: 0,
    idleSeconds: 0,
    remainingSeconds: config.durationSeconds,
    isExpired: false,
  })

  // Timer instance
  const timer = useMemo(() => new WritingTimer(config.durationSeconds), [config.durationSeconds])

  // Metrics hook
  const { metrics, handleTextChange, handlePaste, tickMetrics, resetMetrics } = useWritingMetrics({
    wordTarget: config.wordTarget,
    timer,
  })

  // Draft object for autosave
  const activeDraft: WritingDraft | null = useMemo(() => {
    if (!topic || state === 'idle' || state === 'submitted') return null
    return {
      id: sessionId,
      topic,
      config,
      content,
      state,
      metrics,
      startedAt: null,
      lastActiveAt: null,
      savedAt: 0,
      fontSize,
    }
  }, [sessionId, topic, config, content, state, metrics, fontSize])

  const { lastSaved, isSaving, hasUnsavedChanges, saveError, flushNow } = useDraftAutosave(
    activeDraft,
    state === 'running' || state === 'paused' || state === 'ready',
  )

  // Timer tick interval
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const contentRef = useRef(content)
  contentRef.current = content
  const pendingHydrationRef = useRef<{ totalElapsedSeconds: number; activeWritingSeconds: number; isPaused: boolean } | null>(null)

  useEffect(() => {
    if (pendingHydrationRef.current) {
      timer.hydrate(pendingHydrationRef.current)
      setTimerSnapshot(timer.getSnapshot())
      pendingHydrationRef.current = null
    }
  }, [timer])

  useEffect(() => {
    if (state === 'running') {
      timer.start()
      timerIntervalRef.current = setInterval(() => {
        const { timerSnapshot: snapshot } = tickMetrics(contentRef.current)
        setTimerSnapshot(snapshot)

        if (snapshot.isExpired) {
          // Transition to time expired
          setState('time_expired')
          timer.pause()
        }
      }, 1000)
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current)
        timerIntervalRef.current = null
      }
      if (state === 'paused') {
        timer.pause()
      }
    }

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current)
      }
    }
  }, [state, timer, tickMetrics])

  // Check for existing active draft on initial mount
  useEffect(() => {
    let isMounted = true
    async function restoreDraft() {
      const savedDraft = await localWritingRepository.getActiveDraft()
      if (savedDraft && isMounted && state === 'idle') {
        const hydration = {
          totalElapsedSeconds: savedDraft.metrics.totalElapsedSeconds,
          activeWritingSeconds: savedDraft.metrics.activeWritingSeconds,
          isPaused: true,
        }
        pendingHydrationRef.current = hydration
        setConfig(savedDraft.config)
        setTopic(savedDraft.topic)
        setContent(savedDraft.content)
        setFontSize(savedDraft.fontSize || 'base')
        setSessionId(savedDraft.id)
        // If restored from reload, keep it paused or ready
        setState('paused')
        timer.hydrate(hydration)
        setTimerSnapshot(timer.getSnapshot())
      }
    }
    restoreDraft()
    return () => {
      isMounted = false
    }
  }, [timer, state])

  // Load a topic when category or difficulty changes or on initial setup
  const loadNewTopic = useCallback(
    async (overrideCategory?: typeof config.category, overrideDifficulty?: typeof config.difficulty) => {
      const cat = overrideCategory || config.category
      const diff = overrideDifficulty || config.difficulty
      const newTopic = await localTopicProvider.getRandomTopic({
        category: cat,
        difficulty: diff,
        excludeIds: topic ? [topic.id] : [],
      })
      setTopic(newTopic)
      if (newTopic.suggestedWordTarget) {
        setConfig((prev) => ({ ...prev, wordTarget: newTopic.suggestedWordTarget }))
      }
      return newTopic
    },
    [config.category, config.difficulty, topic],
  )

  // Configure session
  const updateConfig = useCallback((updates: Partial<SessionConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...updates }
      if (updates.durationOption && updates.durationOption !== 'custom' && updates.durationOption !== 'untimed') {
        next.durationSeconds = DURATION_SECONDS[updates.durationOption]
      } else if (updates.durationOption === 'untimed') {
        next.durationSeconds = 0
      } else if (updates.durationOption === 'custom' && !updates.durationSeconds) {
        next.durationSeconds = (next.customDurationMinutes || 25) * 60
      }
      return next
    })
  }, [])

  // Start Writing Session
  const startSession = useCallback(async () => {
    if (!topic) {
      await loadNewTopic()
    }
    if (canTransition(state, 'running') || state === 'idle' || state === 'configured' || state === 'ready') {
      setState('running')
      timer.start()
    }
  }, [topic, loadNewTopic, state, timer])

  // Pause
  const pauseSession = useCallback(() => {
    if (canPause(state, config.strictMode)) {
      setState('paused')
      timer.pause()
    }
  }, [state, config.strictMode, timer])

  // Resume
  const resumeSession = useCallback(() => {
    if (canResume(state)) {
      setState('running')
      timer.start()
    }
  }, [state, timer])

  // Update text
  const onContentChange = useCallback(
    (newText: string) => {
      const prev = content
      setContent(newText)
      handleTextChange(newText, prev)
    },
    [content, handleTextChange],
  )

  // Submit Session
  const submitSession = useCallback(async () => {
    if (state !== 'running' && state !== 'paused' && state !== 'time_expired') return

    await flushNow()
    timer.pause()

    const finalSnapshot = timer.getSnapshot()
    const completed: CompletedSession = {
      id: sessionId,
      topic: topic!,
      config,
      content,
      submittedAt: Date.now(),
      metrics: {
        ...metrics,
        totalElapsedSeconds: finalSnapshot.totalElapsedSeconds,
        activeWritingSeconds: finalSnapshot.activeWritingSeconds,
        idleSeconds: finalSnapshot.idleSeconds,
      },
      timeExpired: state === 'time_expired' || finalSnapshot.isExpired,
    }

    await localWritingRepository.saveCompletedSession(completed)
    setCompletedSession(completed)
    setState('submitted')
  }, [state, flushNow, timer, sessionId, topic, config, content, metrics])

  // Reset or Abandon Session
  const resetSession = useCallback(async () => {
    await localWritingRepository.clearActiveDraft()
    timer.reset()
    resetMetrics()
    setContent('')
    setState('idle')
    setCompletedSession(null)
    setSessionId(`ws-${Date.now()}`)
    setTimerSnapshot({
      totalElapsedSeconds: 0,
      activeWritingSeconds: 0,
      idleSeconds: 0,
      remainingSeconds: config.durationSeconds,
      isExpired: false,
    })
  }, [timer, resetMetrics, config.durationSeconds])

  return {
    config,
    updateConfig,
    topic,
    setTopic,
    loadNewTopic,
    content,
    onContentChange,
    handlePaste,
    state,
    setState,
    fontSize,
    setFontSize,
    focusMode,
    setFocusMode,
    timerSnapshot,
    metrics,
    completedSession,
    lastSaved,
    isSaving,
    hasUnsavedChanges,
    saveError,
    startSession,
    pauseSession,
    resumeSession,
    submitSession,
    resetSession,
  }
}
