import type {
  RaceConfig,
  RaceParticipant,
  RaceStateSnapshot,
  RaceStatus,
} from '../types/race.types'
import {
  createOpponentRuntimeStates,
  getOpponentsForDifficulty,
  type OpponentRuntimeState,
  updateOpponentSimulation,
} from './opponentEngine'

export interface RaceEngineContext {
  snapshot: RaceStateSnapshot
  opponentStates: OpponentRuntimeState[]
  totalPassageChars: number
}

/**
 * Initialize a new race with player and computer opponents.
 */
export function initializeRace(
  config: RaceConfig,
  playerName = 'You'
): { context: RaceEngineContext } {
  const playerParticipant: RaceParticipant = {
    id: 'player-lane-0',
    name: playerName,
    isPlayer: true,
    laneIndex: 0,
    carColor: '#C6F432', // Wordpace signature Lime
    carNumber: 1,
    progress: 0,
    currentWpm: 0,
    targetWpm: 0,
    status: 'waiting',
  }

  const profiles = getOpponentsForDifficulty(config.difficulty, config.opponentCount)
  const opponentStates = createOpponentRuntimeStates(profiles, 1)

  const allParticipants: RaceParticipant[] = [
    playerParticipant,
    ...opponentStates.map((s) => s.participant),
  ]

  const snapshot: RaceStateSnapshot = {
    raceId: config.raceId,
    status: 'idle',
    countdownValue: 3,
    elapsedSeconds: 0,
    participants: allParticipants,
    leaderId: playerParticipant.id,
    finishOrder: [],
    isPlayerFinished: false,
  }

  return {
    context: {
      snapshot,
      opponentStates,
      totalPassageChars: config.passageLengthChars,
    },
  }
}

/**
 * Update the countdown sequence (3 -> 2 -> 1 -> 0 / GO).
 */
export function setCountdownStep(
  snapshot: RaceStateSnapshot,
  countdownValue: number
): RaceStateSnapshot {
  const status: RaceStatus = countdownValue <= 0 ? 'in_progress' : 'countdown'
  const participants = snapshot.participants.map((p) => ({
    ...p,
    status: countdownValue <= 0 ? ('racing' as const) : ('waiting' as const),
  }))

  return {
    ...snapshot,
    status,
    countdownValue,
    participants,
  }
}

/**
 * Ingest authoritative validated progress from player typing.
 */
export function updatePlayerProgress(
  context: RaceEngineContext,
  playerProgress: number,
  playerWpm: number,
  elapsedSeconds: number
): RaceEngineContext {
  const clampedProgress = Math.max(0, Math.min(1.0, playerProgress))
  const isFinished = clampedProgress >= 1.0

  let updatedFinishOrder = [...context.snapshot.finishOrder]
  const playerParticipant = context.snapshot.participants.find((p) => p.isPlayer)
  const wasFinished = playerParticipant?.status === 'finished'

  if (isFinished && !wasFinished && playerParticipant) {
    if (!updatedFinishOrder.includes(playerParticipant.id)) {
      updatedFinishOrder.push(playerParticipant.id)
    }
  }

  const participants = context.snapshot.participants.map((p) => {
    if (!p.isPlayer) return p

    return {
      ...p,
      progress: clampedProgress,
      currentWpm: playerWpm,
      status: isFinished ? ('finished' as const) : ('racing' as const),
      finishTimeSeconds: isFinished
        ? p.finishTimeSeconds ?? elapsedSeconds
        : undefined,
    }
  })

  const { rankedParticipants, leaderId } = rankParticipants(participants, updatedFinishOrder)
  const allFinished = rankedParticipants.every((p) => p.status === 'finished')
  const playerRank = rankedParticipants.find((p) => p.isPlayer)?.rank

  const nextSnapshot: RaceStateSnapshot = {
    ...context.snapshot,
    participants: rankedParticipants,
    leaderId,
    finishOrder: updatedFinishOrder,
    isPlayerFinished: isFinished,
    playerRank,
    status: allFinished ? 'finished' : context.snapshot.status,
  }

  return {
    ...context,
    snapshot: nextSnapshot,
  }
}

/**
 * Step the simulation forward by deltaSeconds.
 */
export function tickRace(
  context: RaceEngineContext,
  deltaSeconds: number
): RaceEngineContext {
  if (context.snapshot.status !== 'in_progress') {
    return context
  }

  const elapsedSeconds = context.snapshot.elapsedSeconds + deltaSeconds

  // Step opponents
  const nextOpponentStates = context.opponentStates.map((state) =>
    updateOpponentSimulation(
      state,
      deltaSeconds,
      context.totalPassageChars,
      elapsedSeconds
    )
  )

  // Track new finishes in finishOrder
  let updatedFinishOrder = [...context.snapshot.finishOrder]
  for (const s of nextOpponentStates) {
    if (s.participant.status === 'finished' && !updatedFinishOrder.includes(s.participant.id)) {
      updatedFinishOrder.push(s.participant.id)
    }
  }

  const player = context.snapshot.participants.find((p) => p.isPlayer)
  if (player?.status === 'finished' && !updatedFinishOrder.includes(player.id)) {
    updatedFinishOrder.push(player.id)
  }

  const currentParticipants: RaceParticipant[] = [
    player ?? context.snapshot.participants[0],
    ...nextOpponentStates.map((s) => s.participant),
  ]

  const { rankedParticipants, leaderId } = rankParticipants(
    currentParticipants,
    updatedFinishOrder
  )

  const allFinished = rankedParticipants.every((p) => p.status === 'finished')
  const playerRank = rankedParticipants.find((p) => p.isPlayer)?.rank

  const nextSnapshot: RaceStateSnapshot = {
    ...context.snapshot,
    elapsedSeconds: Math.round(elapsedSeconds * 100) / 100,
    participants: rankedParticipants,
    leaderId,
    finishOrder: updatedFinishOrder,
    playerRank,
    status: allFinished ? 'finished' : 'in_progress',
  }

  return {
    ...context,
    snapshot: nextSnapshot,
    opponentStates: nextOpponentStates,
  }
}

/**
 * Rank participants deterministically based on finish order or distance covered.
 */
export function rankParticipants(
  participants: readonly RaceParticipant[],
  finishOrder: readonly string[]
): { rankedParticipants: RaceParticipant[]; leaderId: string } {
  // Separate finished from still racing
  const finishedList: RaceParticipant[] = []
  for (const id of finishOrder) {
    const found = participants.find((p) => p.id === id)
    if (found) finishedList.push(found)
  }

  const stillRacing = participants
    .filter((p) => !finishOrder.includes(p.id))
    .sort((a, b) => b.progress - a.progress)

  const fullSorted = [...finishedList, ...stillRacing]

  const rankedParticipants = participants.map((p) => {
    const index = fullSorted.findIndex((sorted) => sorted.id === p.id)
    return {
      ...p,
      rank: index >= 0 ? index + 1 : undefined,
    }
  })

  const leaderId = fullSorted[0]?.id ?? participants[0]?.id ?? ''

  return {
    rankedParticipants,
    leaderId,
  }
}
