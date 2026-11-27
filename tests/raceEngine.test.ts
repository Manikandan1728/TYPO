import { describe, expect, it } from 'vitest'
import {
  initializeRace,
  setCountdownStep,
  updatePlayerProgress,
  tickRace,
  rankParticipants,
} from '../src/features/racing/engine/raceEngine'

describe('Race Simulation Engine', () => {
  it('initializes a race with player at lane 0 and 3 computer opponents', () => {
    const { context } = initializeRace({
      raceId: 'test-race-1',
      passageLengthChars: 200,
      difficulty: 'pro',
      opponentCount: 3,
    })

    expect(context.snapshot.raceId).toBe('test-race-1')
    expect(context.snapshot.status).toBe('idle')
    expect(context.snapshot.participants).toHaveLength(4)

    const player = context.snapshot.participants[0]
    expect(player.isPlayer).toBe(true)
    expect(player.laneIndex).toBe(0)
    expect(player.progress).toBe(0)

    const opponents = context.snapshot.participants.slice(1)
    expect(opponents.every((o) => !o.isPlayer)).toBe(true)
    expect(opponents.map((o) => o.laneIndex)).toEqual([1, 2, 3])
  })

  it('progresses through countdown steps properly', () => {
    const { context } = initializeRace({
      raceId: 'countdown-test',
      passageLengthChars: 150,
      difficulty: 'amateur',
      opponentCount: 3,
    })

    const cd3 = setCountdownStep(context.snapshot, 3)
    expect(cd3.status).toBe('countdown')
    expect(cd3.countdownValue).toBe(3)

    const cdGo = setCountdownStep(cd3, 0)
    expect(cdGo.status).toBe('in_progress')
    expect(cdGo.countdownValue).toBe(0)
    expect(cdGo.participants.every((p) => p.status === 'racing')).toBe(true)
  })

  it('updates player progress authoritatively and marks completion', () => {
    let { context } = initializeRace({
      raceId: 'progress-test',
      passageLengthChars: 100,
      difficulty: 'rookie',
      opponentCount: 3,
    })

    context = updatePlayerProgress(context, 0.5, 60, 10)
    let player = context.snapshot.participants.find((p) => p.isPlayer)
    expect(player?.progress).toBe(0.5)
    expect(player?.currentWpm).toBe(60)
    expect(context.snapshot.isPlayerFinished).toBe(false)

    // Complete race
    context = updatePlayerProgress(context, 1.0, 70, 15)
    player = context.snapshot.participants.find((p) => p.isPlayer)
    expect(player?.progress).toBe(1.0)
    expect(player?.status).toBe('finished')
    expect(context.snapshot.isPlayerFinished).toBe(true)
    expect(context.snapshot.finishOrder).toContain(player?.id)
  })

  it('ticks simulation advancing computer opponents based on target WPM', () => {
    let { context } = initializeRace({
      raceId: 'tick-test',
      passageLengthChars: 100,
      difficulty: 'expert',
      opponentCount: 3,
    })

    context.snapshot = setCountdownStep(context.snapshot, 0) // Start racing

    // Step by 2 seconds
    context = tickRace(context, 2.0)
    expect(context.snapshot.elapsedSeconds).toBe(2)

    // Opponents should have made progress
    const opponents = context.snapshot.participants.filter((p) => !p.isPlayer)
    expect(opponents.every((o) => o.progress > 0)).toBe(true)
  })

  it('correctly ranks participants by finish order first and then progress', () => {
    const participants = [
      { id: 'p1', name: 'Player', isPlayer: true, laneIndex: 0, carColor: '#FFF', carNumber: 1, progress: 0.8, currentWpm: 60, targetWpm: 60, status: 'racing' as const },
      { id: 'b1', name: 'Bot1', isPlayer: false, laneIndex: 1, carColor: '#00F', carNumber: 2, progress: 1.0, currentWpm: 80, targetWpm: 80, status: 'finished' as const },
      { id: 'b2', name: 'Bot2', isPlayer: false, laneIndex: 2, carColor: '#0F0', carNumber: 3, progress: 0.9, currentWpm: 70, targetWpm: 70, status: 'racing' as const },
    ]

    const finishOrder = ['b1']
    const { rankedParticipants, leaderId } = rankParticipants(participants, finishOrder)

    expect(leaderId).toBe('b1')
    expect(rankedParticipants.find((p) => p.id === 'b1')?.rank).toBe(1)
    expect(rankedParticipants.find((p) => p.id === 'b2')?.rank).toBe(2)
    expect(rankedParticipants.find((p) => p.id === 'p1')?.rank).toBe(3)
  })
})
