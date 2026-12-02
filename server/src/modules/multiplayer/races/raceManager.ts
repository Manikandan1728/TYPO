import crypto from 'crypto'
import type { InternalRoom } from '../rooms/roomManager.js'
import {
  DEFAULT_RACE_TIMEOUT_MS,
  RACE_COUNTDOWN_DURATION_MS,
  type AuthoritativePassage,
  type AuthoritativePlayerState,
  type FinalRaceResult,
  type RaceInputOp,
  type RaceLifecycleState,
  type RaceSnapshot,
} from './race.types.js'
import { RacePassageProvider } from './racePassageProvider.js'
import {
  generateFinalStandings,
  processAuthoritativeInput,
  rankPlayers,
} from './raceEngine.js'

export interface InternalRace {
  readonly id: string
  readonly roomId: string
  readonly hostId: string
  readonly passage: AuthoritativePassage
  state: RaceLifecycleState
  version: number
  countdownStartAt: number
  officialStartAt: number
  deadlineAt: number
  completedAt: number | null
  players: Map<string, AuthoritativePlayerState>
  playerSockets: Map<string, string> // userId -> socketId (single active controlling tab lock)
  rateLimits: Map<string, { count: number; windowStart: number }>
  disconnectTimers: Map<string, NodeJS.Timeout> // userId -> 30s grace timer
  finalResult: FinalRaceResult | null
  countdownTimer: NodeJS.Timeout | null
  deadlineTimer: NodeJS.Timeout | null
  broadcastTimer: NodeJS.Timeout | null
  lastPassageId?: string
}

export type RaceManagerResult<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string; details?: unknown } }

export class RaceManager {
  private racesById = new Map<string, InternalRace>()
  private roomToRaceId = new Map<string, string>() // roomId -> raceId
  private userToRaceId = new Map<string, string>() // userId -> raceId
  private completedRaces = new Map<string, FinalRaceResult>() // raceId -> result (cached for rematch)

  /**
   * Initializes and starts a competitive race from an all-ready room.
   */
  startRace(
    room: InternalRoom,
    hostUserId: string,
    onCountdownOver?: (raceId: string, snapshot: RaceSnapshot) => void,
    onDeadlineExpired?: (raceId: string, snapshot: RaceSnapshot) => void,
  ): RaceManagerResult<RaceSnapshot> {
    // 1. Validate host permissions
    if (room.hostId !== hostUserId) {
      return {
        success: false,
        error: { code: 'NOT_HOST', message: 'Only the room host can launch the race.' },
      }
    }

    // 2. Validate room lifecycle & existing active races
    if (this.roomToRaceId.has(room.id)) {
      const activeRace = this.racesById.get(this.roomToRaceId.get(room.id)!)
      if (
        activeRace &&
        (activeRace.state === 'preparing' ||
          activeRace.state === 'countdown' ||
          activeRace.state === 'racing')
      ) {
        return {
          success: false,
          error: { code: 'RACE_ALREADY_ACTIVE', message: 'A race is already running for this room.' },
        }
      }
    }

    // 3. Validate connected participants
    const connectedMembers = Array.from(room.members.values()).filter((m) => m.isConnected)
    if (connectedMembers.length < 2) {
      return {
        success: false,
        error: {
          code: 'INSUFFICIENT_PLAYERS',
          message: 'At least 2 connected players are required to start a competitive race.',
        },
      }
    }

    // 4. Validate readiness
    const unreadyMembers = connectedMembers.filter((m) => !m.isReady)
    if (unreadyMembers.length > 0) {
      return {
        success: false,
        error: {
          code: 'PLAYERS_NOT_READY',
          message: 'All drivers must be in READY status before the race can start.',
        },
      }
    }

    // 5. Select authoritative passage
    const passage = RacePassageProvider.selectPassage(
      room.settings.category,
      room.settings.length,
      room.settings.difficulty,
      room.settings.category,
    )

    const raceId = crypto.randomUUID()
    const now = Date.now()
    const countdownStartAt = now
    const officialStartAt = now + RACE_COUNTDOWN_DURATION_MS
    const deadlineAt = officialStartAt + DEFAULT_RACE_TIMEOUT_MS

    // 6. Build immutable participant roster
    const playersMap = new Map<string, AuthoritativePlayerState>()
    const playerSocketsMap = new Map<string, string>()
    connectedMembers.forEach((m, idx) => {
      const playerState: AuthoritativePlayerState = {
        id: m.id,
        username: m.username,
        displayName: m.displayName,
        avatar: m.avatar,
        vehicleId: m.vehicleId,
        isConnected: true,
        isFinished: false,
        finishTimestamp: null,
        finalRank: null,
        isDNF: false,
        disqualifiedReason: null,
        validatedCursorIndex: 0,
        isStrictBlocked: false,
        uncorrectedErrorIndex: null,
        lastAcknowledgedSeq: -1,
        totalInputs: 0,
        correctInputs: 0,
        incorrectInputs: 0,
        corrections: 0,
        grossWpm: 0,
        correctWpm: 0,
        netWpm: 0,
        accuracy: 100,
        progressNormalized: 0,
        currentRank: idx + 1,
      }
      playersMap.set(m.id, playerState)
      playerSocketsMap.set(m.id, m.primarySocketId)
      this.userToRaceId.set(m.id, raceId)
    })

    const internalRace: InternalRace = {
      id: raceId,
      roomId: room.id,
      hostId: hostUserId,
      passage,
      state: 'countdown',
      version: 1,
      countdownStartAt,
      officialStartAt,
      deadlineAt,
      completedAt: null,
      players: playersMap,
      playerSockets: playerSocketsMap,
      rateLimits: new Map(),
      disconnectTimers: new Map(),
      finalResult: null,
      countdownTimer: null,
      deadlineTimer: null,
      broadcastTimer: null,
    }

    // Setup timers
    internalRace.countdownTimer = setTimeout(() => {
      if (internalRace.state === 'countdown') {
        internalRace.state = 'racing'
        internalRace.version++
        if (onCountdownOver) {
          onCountdownOver(raceId, this.getSnapshot(raceId)!)
        }
      }
    }, RACE_COUNTDOWN_DURATION_MS)

    internalRace.deadlineTimer = setTimeout(() => {
      if (internalRace.state === 'racing') {
        this.terminateRaceDueToTimeout(raceId)
        if (onDeadlineExpired) {
          onDeadlineExpired(raceId, this.getSnapshot(raceId)!)
        }
      }
    }, RACE_COUNTDOWN_DURATION_MS + DEFAULT_RACE_TIMEOUT_MS)

    this.racesById.set(raceId, internalRace)
    this.roomToRaceId.set(room.id, raceId)

    return {
      success: true,
      data: this.getSnapshot(raceId)!,
    }
  }

  /**
   * Processes a batch of typing operations from an authenticated player.
   */
  processInputBatch(
    raceId: string,
    userId: string,
    operations: RaceInputOp[],
    now: number = Date.now(),
    socketId?: string,
  ): RaceManagerResult<{
    snapshot: RaceSnapshot
    acceptedSeq: number
    isFinished: boolean
    allFinished: boolean
  }> {
    const race = this.racesById.get(raceId)
    if (!race) {
      return { success: false, error: { code: 'RACE_NOT_FOUND', message: 'Active race not found.' } }
    }

    // Socket lock: prevent multi-tab concurrency
    if (socketId && race.playerSockets.has(userId)) {
      const activeSocketId = race.playerSockets.get(userId)
      if (activeSocketId && activeSocketId !== socketId) {
        return {
          success: false,
          error: {
            code: 'SECONDARY_TAB_BLOCKED',
            message: 'Race controls are active in another tab or device for this account.',
          },
        }
      }
    }

    const player = race.players.get(userId)
    if (!player) {
      return {
        success: false,
        error: { code: 'NOT_PARTICIPANT', message: 'You are not a registered racer in this race.' },
      }
    }

    if (race.state === 'countdown' && now < race.officialStartAt) {
      return {
        success: false,
        error: { code: 'RACE_NOT_STARTED', message: 'Race is in countdown. Typing is disabled.' },
      }
    }

    if (race.state !== 'racing' && race.state !== 'countdown') {
      return {
        success: false,
        error: { code: 'RACE_TERMINAL', message: 'Inputs rejected. Race has ended or cancelled.' },
      }
    }

    // Rate-limiting check per player (allow bursts during high speed typing or test runners up to 300 ops/sec)
    let rl = race.rateLimits.get(userId)
    if (!rl || now - rl.windowStart > 1000) {
      rl = { count: 0, windowStart: now }
      race.rateLimits.set(userId, rl)
    }
    rl.count += operations.length
    if (rl.count > 300) {
      return {
        success: false,
        error: { code: 'RATE_LIMITED', message: 'Input burst limit exceeded.' },
      }
    }

    // Process inputs sequentially
    let updatedPlayer = player
    for (const op of operations) {
      updatedPlayer = processAuthoritativeInput(
        updatedPlayer,
        op,
        race.passage,
        now,
        race.officialStartAt,
      )
    }

    race.players.set(userId, updatedPlayer)
    race.version++

    // Recompute standings
    const ranked = rankPlayers(Array.from(race.players.values()))
    for (const p of ranked) {
      race.players.set(p.id, p)
    }

    // Check if all connected eligible racers have completed
    const activeRacers = Array.from(race.players.values()).filter(
      (p) => !p.isFinished && !p.isDNF && p.isConnected,
    )
    console.log(`[RACE ENGINE DEBUG] activeRacers count=${activeRacers.length}`, Array.from(race.players.values()).map(p => ({ username: p.username, cursor: p.validatedCursorIndex, finished: p.isFinished, charCount: race.passage.characterCount })))
    const allFinished = activeRacers.length === 0

    if (allFinished && (race.state === 'racing' || race.state === 'countdown')) {
      console.log(`[RACE ENGINE] All racers completed for race ${raceId}. Invoking completeRace...`)
      this.completeRace(raceId, now)
    }

    const currentSnapshot = this.getSnapshot(raceId)!

    return {
      success: true,
      data: {
        snapshot: currentSnapshot,
        acceptedSeq: updatedPlayer.lastAcknowledgedSeq,
        isFinished: updatedPlayer.isFinished,
        allFinished,
      },
    }
  }

  /**
   * Starts the authoritative 10Hz periodic snapshot broadcast timer for an active race.
   * Ensures at most one active periodic timer per race.
   */
  startPeriodicBroadcast(
    raceId: string,
    onTick: (snapshot: RaceSnapshot) => void,
    intervalMs: number = 100,
  ): boolean {
    const race = this.racesById.get(raceId)
    if (!race || race.state !== 'racing') return false

    if (race.broadcastTimer) {
      clearInterval(race.broadcastTimer)
      race.broadcastTimer = null
    }

    race.broadcastTimer = setInterval(() => {
      const current = this.racesById.get(raceId)
      if (!current || current.state !== 'racing') {
        if (current?.broadcastTimer) {
          clearInterval(current.broadcastTimer)
          current.broadcastTimer = null
        }
        return
      }
      current.version++
      const snap = this.getSnapshot(raceId)
      if (snap) {
        onTick(snap)
      }
    }, intervalMs)

    return true
  }

  /**
   * Completes the race and generates authoritative final results.
   */
  completeRace(raceId: string, now: number = Date.now()): FinalRaceResult | null {
    const race = this.racesById.get(raceId)
    if (!race || race.state === 'completed' || race.state === 'cancelled') {
      return race?.finalResult || null
    }

    if (race.countdownTimer) clearTimeout(race.countdownTimer)
    if (race.deadlineTimer) clearTimeout(race.deadlineTimer)
    if (race.broadcastTimer) clearInterval(race.broadcastTimer)
    for (const timer of race.disconnectTimers.values()) {
      clearTimeout(timer)
    }
    race.disconnectTimers.clear()

    // Mark any unfinished disconnected players as DNF so they aren't falsely flagged
    for (const [id, player] of race.players.entries()) {
      if (!player.isFinished && !player.isDNF) {
        race.players.set(id, {
          ...player,
          isDNF: true,
          disqualifiedReason: player.isConnected ? 'RACE_ENDED' : 'DISCONNECTED_BEFORE_FINISH',
        })
      }
      this.userToRaceId.delete(id)
    }

    race.state = 'completed'
    race.completedAt = now
    race.version++

    // Final rankings
    const ranked = rankPlayers(Array.from(race.players.values()))
    const standings = generateFinalStandings(ranked, race.officialStartAt)

    const finalResult: FinalRaceResult = {
      raceId: race.id,
      roomId: race.roomId,
      completedAt: now,
      durationMs: Math.max(0, now - race.officialStartAt),
      passage: race.passage,
      standings,
    }

    race.finalResult = finalResult
    this.completedRaces.set(race.id, finalResult)

    return finalResult
  }

  /**
   * Cancels the race due to room abandonment or host termination.
   */
  cancelRace(raceId: string, reason: string = 'ROOM_DISSOLVED'): RaceSnapshot | null {
    const race = this.racesById.get(raceId)
    if (!race || race.state === 'completed' || race.state === 'cancelled') {
      return this.getSnapshot(raceId)
    }

    if (race.countdownTimer) clearTimeout(race.countdownTimer)
    if (race.deadlineTimer) clearTimeout(race.deadlineTimer)
    if (race.broadcastTimer) clearInterval(race.broadcastTimer)
    for (const timer of race.disconnectTimers.values()) {
      clearTimeout(timer)
    }
    race.disconnectTimers.clear()

    race.state = 'cancelled'
    race.version++

    for (const [id, player] of race.players.entries()) {
      race.players.set(id, {
        ...player,
        isDNF: true,
        disqualifiedReason: reason,
      })
      this.userToRaceId.delete(id)
    }

    return this.getSnapshot(raceId)
  }

  /**
   * Handles timeout expiration by marking unfinished racers as DNF.
   */
  private terminateRaceDueToTimeout(raceId: string): void {
    const race = this.racesById.get(raceId)
    if (!race || race.state !== 'racing') return

    const now = Date.now()
    for (const [id, player] of race.players.entries()) {
      if (!player.isFinished) {
        race.players.set(id, {
          ...player,
          isDNF: true,
          disqualifiedReason: 'TIMEOUT',
        })
      }
    }
    this.completeRace(raceId, now)
  }

  /**
   * Marks a racer temporarily disconnected without corrupting race progress.
   * Starts a 30-second grace timer before declaring DNF.
   */
  handlePlayerDisconnect(
    userId: string,
    onGraceExpired?: (raceId: string, snapshot: RaceSnapshot) => void,
  ): RaceSnapshot | null {
    const raceId = this.userToRaceId.get(userId)
    if (!raceId) return null

    const race = this.racesById.get(raceId)
    if (!race || race.state === 'completed' || race.state === 'cancelled') return null

    const player = race.players.get(userId)
    if (player) {
      race.players.set(userId, {
        ...player,
        isConnected: false,
      })
      race.version++

      // Clear any prior timer
      if (race.disconnectTimers.has(userId)) {
        clearTimeout(race.disconnectTimers.get(userId)!)
      }

      // If the player isn't finished and race is active, set 30s grace timer
      if (!player.isFinished && !player.isDNF) {
        const timer = setTimeout(() => {
          const currentRace = this.racesById.get(raceId)
          if (!currentRace || currentRace.state === 'completed' || currentRace.state === 'cancelled') return
          const currentPlayer = currentRace.players.get(userId)
          if (currentPlayer && !currentPlayer.isConnected && !currentPlayer.isFinished) {
            currentRace.players.set(userId, {
              ...currentPlayer,
              isDNF: true,
              disqualifiedReason: 'DISCONNECTED_GRACE_EXPIRED',
            })
            currentRace.version++

            // Check if remaining active racers are done
            const remainingActive = Array.from(currentRace.players.values()).filter(
              (p) => !p.isFinished && !p.isDNF && p.isConnected,
            )
            if (remainingActive.length === 0) {
              this.completeRace(raceId, Date.now())
            }

            const currentSnap = this.getSnapshot(raceId)
            if (currentSnap && onGraceExpired) {
              onGraceExpired(raceId, currentSnap)
            }
          }
        }, 30000)

        race.disconnectTimers.set(userId, timer)
      }
    }

    return this.getSnapshot(raceId)
  }

  /**
   * Removes a kicked or departing player from an active race so they do not stall completion.
   */
  removePlayerFromRace(userId: string, reason: string = 'LEFT_ROOM'): RaceSnapshot | null {
    const raceId = this.userToRaceId.get(userId)
    if (!raceId) return null

    const race = this.racesById.get(raceId)
    if (!race || race.state === 'completed' || race.state === 'cancelled') {
      this.userToRaceId.delete(userId)
      return null
    }

    if (race.disconnectTimers.has(userId)) {
      clearTimeout(race.disconnectTimers.get(userId)!)
      race.disconnectTimers.delete(userId)
    }

    const player = race.players.get(userId)
    if (player && !player.isFinished && !player.isDNF) {
      race.players.set(userId, {
        ...player,
        isConnected: false,
        isDNF: true,
        disqualifiedReason: reason,
      })
      race.version++
    }

    this.userToRaceId.delete(userId)

    const remainingActive = Array.from(race.players.values()).filter(
      (p) => !p.isFinished && !p.isDNF && p.isConnected,
    )
    if (remainingActive.length === 0 && (race.state === 'racing' || race.state === 'countdown')) {
      this.completeRace(raceId, Date.now())
    }

    return this.getSnapshot(raceId)
  }

  /**
   * Reattaches an authenticated racer back to their live race.
   * Cancels disconnect grace timer and updates active socket.
   */
  handlePlayerReconnect(userId: string, newSocketId?: string): RaceSnapshot | null {
    const raceId = this.userToRaceId.get(userId)
    if (!raceId) return null

    const race = this.racesById.get(raceId)
    if (!race || race.state === 'completed' || race.state === 'cancelled') {
      this.userToRaceId.delete(userId)
      return null
    }

    // Cancel 30s timer if running
    if (race.disconnectTimers.has(userId)) {
      clearTimeout(race.disconnectTimers.get(userId)!)
      race.disconnectTimers.delete(userId)
    }

    if (newSocketId) {
      race.playerSockets.set(userId, newSocketId)
    }

    const player = race.players.get(userId)
    if (player) {
      race.players.set(userId, {
        ...player,
        isConnected: true,
      })
      race.version++
    }

    return this.getSnapshot(raceId)
  }

  /**
   * Returns authoritative public snapshot without leaking private socket/auth tokens.
   */
  getSnapshot(raceId: string): RaceSnapshot | null {
    const race = this.racesById.get(raceId)
    if (!race) return null

    const playersList = Array.from(race.players.values())
    const finishedCount = playersList.filter((p) => p.isFinished).length

    return {
      raceId: race.id,
      roomId: race.roomId,
      state: race.state,
      version: race.version,
      serverTime: Date.now(),
      countdownStartAt: race.countdownStartAt,
      officialStartAt: race.officialStartAt,
      deadlineAt: race.deadlineAt,
      passage: {
        id: race.passage.id,
        title: race.passage.title,
        author: race.passage.author,
        lengthCategory: race.passage.lengthCategory,
        characterCount: race.passage.characterCount,
        wordCount: race.passage.wordCount,
      },
      players: playersList,
      totalPlayers: playersList.length,
      finishedCount,
    }
  }

  getRaceByRoomId(roomId: string): InternalRace | undefined {
    const raceId = this.roomToRaceId.get(roomId)
    return raceId ? this.racesById.get(raceId) : undefined
  }

  getRaceById(raceId: string): InternalRace | undefined {
    return this.racesById.get(raceId)
  }

  getRaceForUser(userId: string): InternalRace | undefined {
    const raceId = this.userToRaceId.get(userId)
    if (!raceId) return undefined
    const race = this.racesById.get(raceId)
    if (!race || race.state === 'completed' || race.state === 'cancelled') {
      this.userToRaceId.delete(userId)
      return undefined
    }
    return race
  }

  getPassageForRace(raceId: string): AuthoritativePassage | undefined {
    return this.racesById.get(raceId)?.passage
  }

  /**
   * Cleans up race resources when returning to lobby for a rematch.
   */
  resetRoomRace(roomId: string): void {
    const raceId = this.roomToRaceId.get(roomId)
    if (!raceId) return

    const race = this.racesById.get(raceId)
    if (race) {
      if (race.countdownTimer) clearTimeout(race.countdownTimer)
      if (race.deadlineTimer) clearTimeout(race.deadlineTimer)
      if (race.broadcastTimer) clearInterval(race.broadcastTimer)
      for (const timer of race.disconnectTimers.values()) {
        clearTimeout(timer)
      }
      race.disconnectTimers.clear()
      for (const playerId of race.players.keys()) {
        this.userToRaceId.delete(playerId)
      }
      this.racesById.delete(raceId)
    }
    this.roomToRaceId.delete(roomId)
  }

  /**
   * Cleans up all active race resources, clears timers, and resets race registries.
   */
  shutdown(): void {
    for (const race of this.racesById.values()) {
      if (race.countdownTimer) clearTimeout(race.countdownTimer)
      if (race.deadlineTimer) clearTimeout(race.deadlineTimer)
      if (race.broadcastTimer) clearInterval(race.broadcastTimer)
      for (const timer of race.disconnectTimers.values()) {
        clearTimeout(timer)
      }
      race.disconnectTimers.clear()
      if (race.state === 'countdown' || race.state === 'racing') {
        race.state = 'cancelled'
      }
    }
    this.racesById.clear()
    this.roomToRaceId.clear()
    this.userToRaceId.clear()
  }
}

export const raceManager = new RaceManager()
