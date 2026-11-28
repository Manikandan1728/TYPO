import type { AuthoritativePlayerState, RaceSnapshot } from '../types/race.types'

export interface InterpolatedParticipantState {
  readonly id: string
  readonly username: string
  readonly displayName: string
  readonly avatar: string
  readonly vehicleId: string
  readonly laneIndex: number
  readonly isConnected: boolean
  readonly isFinished: boolean
  readonly isDNF: boolean
  readonly isStrictBlocked: boolean
  readonly validatedCursorIndex: number
  readonly authoritativeProgress: number
  readonly visualProgress: number
  readonly currentWpm: number
  readonly accuracy: number
  readonly rank: number
}

export interface InterpolatedRaceFrame {
  readonly raceId: string
  readonly version: number
  readonly renderTimestamp: number
  readonly participants: readonly InterpolatedParticipantState[]
}

/**
 * SnapshotInterpolationBuffer maintains a ring of recent authoritative server snapshots
 * and calculates smooth visual vehicle progress using hermite/linear interpolation
 * delayed by a configurable interpolation window (typically 100ms - 150ms).
 */
export class SnapshotInterpolationBuffer {
  private snapshots: RaceSnapshot[] = []
  private currentRaceId: string | null = null
  private interpolationDelayMs: number
  private readonly maxBufferSize: number

  constructor(interpolationDelayMs: number = 100, maxBufferSize: number = 20) {
    this.interpolationDelayMs = interpolationDelayMs
    this.maxBufferSize = maxBufferSize
  }

  /**
   * Pushes a new authoritative snapshot into the buffer.
   * Rejects stale versions or snapshots belonging to different races.
   */
  pushSnapshot(snapshot: RaceSnapshot): boolean {
    // Race isolation
    if (this.currentRaceId && this.currentRaceId !== snapshot.raceId) {
      if (snapshot.state === 'preparing' || snapshot.state === 'countdown' || snapshot.state === 'racing') {
        // Reset buffer for new race
        this.reset(snapshot.raceId)
      } else {
        return false
      }
    }

    if (!this.currentRaceId) {
      this.currentRaceId = snapshot.raceId
    }

    // Reject stale versions
    if (this.snapshots.length > 0) {
      const latest = this.snapshots[this.snapshots.length - 1]
      if (snapshot.version <= latest.version) {
        return false
      }
    }

    this.snapshots.push(snapshot)

    // Bound buffer size
    if (this.snapshots.length > this.maxBufferSize) {
      this.snapshots.shift()
    }

    return true
  }

  /**
   * Interpolates all participants' visual states for the given target render time.
   * targetRenderTime = estimatedServerTime - interpolationDelayMs.
   */
  interpolate(targetRenderTime: number, localPlayerId?: string): InterpolatedRaceFrame | null {
    if (this.snapshots.length === 0) return null

    // If only one snapshot exists, return its exact values
    if (this.snapshots.length === 1) {
      const snap = this.snapshots[0]
      return {
        raceId: snap.raceId,
        version: snap.version,
        renderTimestamp: targetRenderTime,
        participants: this.mapParticipants(snap.players, (p) => ({ visualProgress: p.progressNormalized })),
      }
    }

    // Find the two surrounding snapshots [prev, next] for targetRenderTime
    let prevIndex = -1
    for (let i = 0; i < this.snapshots.length; i++) {
      if (this.snapshots[i].serverTime <= targetRenderTime) {
        prevIndex = i
      } else {
        break
      }
    }

    // If target is older than oldest snapshot, clamp to oldest
    if (prevIndex === -1) {
      const oldest = this.snapshots[0]
      return {
        raceId: oldest.raceId,
        version: oldest.version,
        renderTimestamp: targetRenderTime,
        participants: this.mapParticipants(oldest.players, (p) => ({
          factor: 0,
          base: oldest,
          visualProgress: p.progressNormalized,
        })),
      }
    }

    // If target is newer than newest snapshot (network lag / stall), clamp to latest without unbounded extrapolation
    if (prevIndex === this.snapshots.length - 1) {
      const latest = this.snapshots[this.snapshots.length - 1]
      return {
        raceId: latest.raceId,
        version: latest.version,
        renderTimestamp: targetRenderTime,
        participants: this.mapParticipants(latest.players, (p) => ({
          factor: 1,
          base: latest,
          visualProgress: p.isFinished ? 1.0 : Math.min(0.999, p.progressNormalized),
        })),
      }
    }

    const snap0 = this.snapshots[prevIndex]
    const snap1 = this.snapshots[prevIndex + 1]

    const timeDelta = Math.max(1, snap1.serverTime - snap0.serverTime)
    const factor = Math.min(1.0, Math.max(0.0, (targetRenderTime - snap0.serverTime) / timeDelta))

    const nextPlayerMap = new Map<string, AuthoritativePlayerState>()
    for (const p of snap1.players) {
      nextPlayerMap.set(p.id, p)
    }

    const participants: InterpolatedParticipantState[] = snap0.players.map((p0, idx) => {
      const p1 = nextPlayerMap.get(p0.id) || p0
      const isLocal = localPlayerId && p0.id === localPlayerId

      // For remote players, linearly interpolate between confirmed progress
      let visualProgress: number
      if (isLocal) {
        // Local player visual progress snaps closer to latest confirmed progress
        visualProgress = p0.progressNormalized + (p1.progressNormalized - p0.progressNormalized) * factor
      } else {
        visualProgress = p0.progressNormalized + (p1.progressNormalized - p0.progressNormalized) * factor
      }

      // Never visually cross finish line (1.0) until confirmed completed by authoritative server
      if (!p1.isFinished && visualProgress >= 1.0) {
        visualProgress = 0.999
      }
      if (p1.isFinished) {
        visualProgress = 1.0
      }

      return {
        id: p0.id,
        username: p0.username,
        displayName: p0.displayName,
        avatar: p0.avatar,
        vehicleId: p0.vehicleId,
        laneIndex: idx,
        isConnected: p1.isConnected,
        isFinished: p1.isFinished,
        isDNF: p1.isDNF,
        isStrictBlocked: p1.isStrictBlocked,
        validatedCursorIndex: p1.validatedCursorIndex,
        authoritativeProgress: p1.progressNormalized,
        visualProgress: Math.min(1.0, Math.max(0.0, visualProgress)),
        currentWpm: p1.correctWpm,
        accuracy: p1.accuracy,
        rank: p1.finalRank || p1.currentRank,
      }
    })

    return {
      raceId: snap1.raceId,
      version: snap1.version,
      renderTimestamp: targetRenderTime,
      participants,
    }
  }

  private mapParticipants(
    players: readonly AuthoritativePlayerState[],
    getExtra: (p: AuthoritativePlayerState) => { visualProgress?: number },
  ): InterpolatedParticipantState[] {
    return players.map((p, idx) => {
      const extra = getExtra(p)
      return {
        id: p.id,
        username: p.username,
        displayName: p.displayName,
        avatar: p.avatar,
        vehicleId: p.vehicleId,
        laneIndex: idx,
        isConnected: p.isConnected,
        isFinished: p.isFinished,
        isDNF: p.isDNF,
        isStrictBlocked: p.isStrictBlocked,
        validatedCursorIndex: p.validatedCursorIndex,
        authoritativeProgress: p.progressNormalized,
        visualProgress: extra.visualProgress ?? p.progressNormalized,
        currentWpm: p.correctWpm,
        accuracy: p.accuracy,
        rank: p.finalRank || p.currentRank,
      }
    })
  }

  /**
   * Resets the buffer for a clean rematch.
   */
  reset(newRaceId: string | null = null): void {
    this.snapshots = []
    this.currentRaceId = newRaceId
  }

  setInterpolationDelay(delayMs: number): void {
    this.interpolationDelayMs = Math.max(20, Math.min(500, delayMs))
  }

  getInterpolationDelay(): number {
    return this.interpolationDelayMs
  }

  getBufferSize(): number {
    return this.snapshots.length
  }
}
