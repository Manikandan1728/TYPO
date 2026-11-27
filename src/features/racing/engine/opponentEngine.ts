import type { OpponentDifficulty, OpponentProfile, RaceParticipant } from '../types/race.types'

const OPPONENT_CATALOG: readonly OpponentProfile[] = [
  // Rookie (20 - 35 WPM)
  {
    id: 'bot-rookie-1',
    name: 'PistonPup',
    difficulty: 'rookie',
    minWpm: 22,
    maxWpm: 32,
    targetWpm: 28,
    variance: 4,
    errorFrequency: 0.15,
    carColor: '#38BDF8', // Sky blue
    carNumber: 12,
  },
  {
    id: 'bot-rookie-2',
    name: 'CruiserSam',
    difficulty: 'rookie',
    minWpm: 25,
    maxWpm: 35,
    targetWpm: 30,
    variance: 5,
    errorFrequency: 0.12,
    carColor: '#FB923C', // Orange
    carNumber: 24,
  },
  {
    id: 'bot-rookie-3',
    name: 'NoviceNova',
    difficulty: 'rookie',
    minWpm: 24,
    maxWpm: 34,
    targetWpm: 29,
    variance: 4,
    errorFrequency: 0.14,
    carColor: '#A78BFA', // Purple
    carNumber: 33,
  },

  // Amateur (35 - 50 WPM)
  {
    id: 'bot-amateur-1',
    name: 'ShiftRider',
    difficulty: 'amateur',
    minWpm: 38,
    maxWpm: 48,
    targetWpm: 44,
    variance: 5,
    errorFrequency: 0.08,
    carColor: '#34D399', // Emerald
    carNumber: 7,
  },
  {
    id: 'bot-amateur-2',
    name: 'AeroPilot',
    difficulty: 'amateur',
    minWpm: 40,
    maxWpm: 50,
    targetWpm: 46,
    variance: 4,
    errorFrequency: 0.07,
    carColor: '#F43F5E', // Rose
    carNumber: 18,
  },
  {
    id: 'bot-amateur-3',
    name: 'CircuitFox',
    difficulty: 'amateur',
    minWpm: 36,
    maxWpm: 46,
    targetWpm: 42,
    variance: 5,
    errorFrequency: 0.09,
    carColor: '#FACC15', // Yellow
    carNumber: 42,
  },

  // Pro (55 - 75 WPM)
  {
    id: 'bot-pro-1',
    name: 'TurboGhost',
    difficulty: 'pro',
    minWpm: 58,
    maxWpm: 72,
    targetWpm: 66,
    variance: 6,
    errorFrequency: 0.04,
    carColor: '#22D3EE', // Cyan
    carNumber: 99,
  },
  {
    id: 'bot-pro-2',
    name: 'ApexStriker',
    difficulty: 'pro',
    minWpm: 60,
    maxWpm: 74,
    targetWpm: 68,
    variance: 5,
    errorFrequency: 0.03,
    carColor: '#EC4899', // Pink
    carNumber: 55,
  },
  {
    id: 'bot-pro-3',
    name: 'VelocityViper',
    difficulty: 'pro',
    minWpm: 56,
    maxWpm: 70,
    targetWpm: 64,
    variance: 6,
    errorFrequency: 0.05,
    carColor: '#818CF8', // Indigo
    carNumber: 88,
  },

  // Elite (75 - 95 WPM)
  {
    id: 'bot-elite-1',
    name: 'MonzaPhantom',
    difficulty: 'elite',
    minWpm: 78,
    maxWpm: 92,
    targetWpm: 86,
    variance: 4,
    errorFrequency: 0.02,
    carColor: '#10B981', // Green
    carNumber: 1,
  },
  {
    id: 'bot-elite-2',
    name: 'DriftKitsune',
    difficulty: 'elite',
    minWpm: 80,
    maxWpm: 94,
    targetWpm: 88,
    variance: 4,
    errorFrequency: 0.015,
    carColor: '#E11D48', // Crimson
    carNumber: 4,
  },
  {
    id: 'bot-elite-3',
    name: 'RedlineRacer',
    difficulty: 'elite',
    minWpm: 76,
    maxWpm: 90,
    targetWpm: 84,
    variance: 5,
    errorFrequency: 0.02,
    carColor: '#F59E0B', // Amber
    carNumber: 11,
  },

  // Expert (100 - 125 WPM)
  {
    id: 'bot-expert-1',
    name: 'SilverArrow',
    difficulty: 'expert',
    minWpm: 102,
    maxWpm: 122,
    targetWpm: 112,
    variance: 3,
    errorFrequency: 0.008,
    carColor: '#E2E8F0', // Platinum
    carNumber: 44,
  },
  {
    id: 'bot-expert-2',
    name: 'OversteerDan',
    difficulty: 'expert',
    minWpm: 105,
    maxWpm: 125,
    targetWpm: 115,
    variance: 4,
    errorFrequency: 0.005,
    carColor: '#C6F432', // Wordpace Lime
    carNumber: 77,
  },
  {
    id: 'bot-expert-3',
    name: 'HyperionGrand',
    difficulty: 'expert',
    minWpm: 100,
    maxWpm: 120,
    targetWpm: 110,
    variance: 3,
    errorFrequency: 0.01,
    carColor: '#38BDF8', // Blue
    carNumber: 16,
  },
]

export interface OpponentRuntimeState {
  readonly profile: OpponentProfile
  readonly participant: RaceParticipant
  readonly phaseOffset: number
  readonly hesitationRemainingSeconds: number
}

/**
 * Select opponent profiles matching a specified difficulty level.
 */
export function getOpponentsForDifficulty(
  difficulty: OpponentDifficulty,
  count = 3
): OpponentProfile[] {
  const matching = OPPONENT_CATALOG.filter((op) => op.difficulty === difficulty)
  if (matching.length >= count) {
    return matching.slice(0, count)
  }
  // Fallback to any opponents if not enough in tier
  return OPPONENT_CATALOG.slice(0, count)
}

/**
 * Initialize simulated opponent runtime states.
 */
export function createOpponentRuntimeStates(
  profiles: readonly OpponentProfile[],
  startingLaneIndex = 1
): OpponentRuntimeState[] {
  return profiles.map((p, index) => {
    const laneIndex = startingLaneIndex + index
    return {
      profile: p,
      participant: {
        id: p.id,
        name: p.name,
        isPlayer: false,
        laneIndex,
        carColor: p.carColor,
        carNumber: p.carNumber,
        progress: 0,
        currentWpm: p.targetWpm,
        targetWpm: p.targetWpm,
        status: 'waiting',
      },
      phaseOffset: index * 1.7 + 0.5,
      hesitationRemainingSeconds: 0,
    }
  })
}

/**
 * Advance an opponent's simulated typing progress by deltaSeconds.
 */
export function updateOpponentSimulation(
  state: OpponentRuntimeState,
  deltaSeconds: number,
  totalPassageChars: number,
  elapsedSeconds: number
): OpponentRuntimeState {
  if (state.participant.status === 'finished' || state.participant.progress >= 1.0) {
    return state
  }

  // Handle hesitation pause (simulating a typo & backspace correction)
  if (state.hesitationRemainingSeconds > 0) {
    const remaining = Math.max(0, state.hesitationRemainingSeconds - deltaSeconds)
    return {
      ...state,
      hesitationRemainingSeconds: remaining,
      participant: {
        ...state.participant,
        status: 'racing',
        currentWpm: Math.round(state.profile.targetWpm * 0.4),
      },
    }
  }

  // Random hesitation trigger check
  if (Math.random() < state.profile.errorFrequency * deltaSeconds) {
    // Pause for 200ms to 450ms
    const hesitationTime = 0.2 + Math.random() * 0.25
    return {
      ...state,
      hesitationRemainingSeconds: hesitationTime,
      participant: {
        ...state.participant,
        status: 'racing',
      },
    }
  }

  // Calculate dynamic WPM with organic wave variation
  const wave = Math.sin(elapsedSeconds * 1.2 + state.phaseOffset)
  const currentWpm = Math.max(
    state.profile.minWpm,
    Math.min(state.profile.maxWpm, state.profile.targetWpm + wave * state.profile.variance)
  )

  // Convert WPM to characters per second: 1 word = 5 characters
  const charsPerSecond = (currentWpm * 5) / 60
  const progressIncrement = totalPassageChars > 0 ? (charsPerSecond * deltaSeconds) / totalPassageChars : 0

  const nextProgress = Math.min(1.0, state.participant.progress + progressIncrement)
  const isNowFinished = nextProgress >= 1.0

  const updatedParticipant: RaceParticipant = {
    ...state.participant,
    progress: nextProgress,
    currentWpm: Math.round(currentWpm),
    status: isNowFinished ? 'finished' : 'racing',
    finishTimeSeconds: isNowFinished
      ? state.participant.finishTimeSeconds ?? elapsedSeconds
      : undefined,
  }

  return {
    ...state,
    participant: updatedParticipant,
  }
}
