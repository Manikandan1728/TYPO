import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { RaceCountdown } from '../src/features/multiplayer/components/RaceCountdown'
import { MultiplayerRaceTrack } from '../src/features/multiplayer/components/MultiplayerRaceTrack'
import { MultiplayerTypingPanel } from '../src/features/multiplayer/components/MultiplayerTypingPanel'
import { LiveRaceStandings } from '../src/features/multiplayer/components/LiveRaceStandings'
import { MultiplayerRaceResults } from '../src/features/multiplayer/components/MultiplayerRaceResults'
import type {
  AuthoritativePassage,
  AuthoritativePlayerState,
} from '../src/features/multiplayer/types/race.types'

const mockPassage: AuthoritativePassage = {
  id: 'test-passage',
  title: 'Circuit Mastery',
  author: 'Wordpace',
  genre: 'motorsport',
  lengthCategory: 'short',
  text: 'Speed requires precision.',
  characterCount: 25,
  wordCount: 3,
  version: 1,
}

const mockPlayers: AuthoritativePlayerState[] = [
  {
    id: 'p1',
    username: 'driverA',
    displayName: 'Driver Alpha',
    avatar: 'DA',
    vehicleId: 'apex-gt',
    isConnected: true,
    isFinished: false,
    finishTimestamp: null,
    finalRank: null,
    isDNF: false,
    disqualifiedReason: null,
    validatedCursorIndex: 12,
    isStrictBlocked: false,
    uncorrectedErrorIndex: null,
    lastAcknowledgedSeq: 5,
    totalInputs: 12,
    correctInputs: 12,
    incorrectInputs: 0,
    corrections: 0,
    grossWpm: 45,
    correctWpm: 45,
    netWpm: 45,
    accuracy: 100,
    progressNormalized: 0.48,
    currentRank: 1,
  },
  {
    id: 'p2',
    username: 'driverB',
    displayName: 'Driver Beta',
    avatar: 'DB',
    vehicleId: 'phantom-r',
    isConnected: true,
    isFinished: false,
    finishTimestamp: null,
    finalRank: null,
    isDNF: false,
    disqualifiedReason: null,
    validatedCursorIndex: 8,
    isStrictBlocked: true, // Error blocked!
    uncorrectedErrorIndex: 8,
    lastAcknowledgedSeq: 4,
    totalInputs: 9,
    correctInputs: 8,
    incorrectInputs: 1,
    corrections: 0,
    grossWpm: 32,
    correctWpm: 30,
    netWpm: 28,
    accuracy: 88.9,
    progressNormalized: 0.32,
    currentRank: 2,
  },
]

describe('Multiplayer Race UI Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('1. renders RaceCountdown with initial countdown value', () => {
    const now = Date.now()
    render(
      <RaceCountdown
        officialStartAt={now + 3000}
        serverTime={now}
      />,
    )
    expect(screen.getByTestId('race-countdown-overlay')).toBeInTheDocument()
    expect(screen.getByTestId('countdown-number')).toHaveTextContent(/^[1-3]$/)
  })

  it('2. renders MultiplayerRaceTrack lanes and progression', () => {
    render(<MultiplayerRaceTrack players={mockPlayers} currentUserId="p1" />)
    expect(screen.getByTestId('multiplayer-race-track')).toBeInTheDocument()
    expect(screen.getByText(/Driver Alpha \(You\)/)).toBeInTheDocument()
    expect(screen.getByText(/Driver Beta/)).toBeInTheDocument()
    expect(screen.getByText('BRAKING (ERROR)')).toBeInTheDocument()
  })

  it('3. renders MultiplayerTypingPanel and handles key capture', () => {
    const handleKey = vi.fn()
    render(
      <MultiplayerTypingPanel
        passage={mockPassage}
        cursorIndex={0}
        isBlocked={false}
        isFinished={false}
        disabled={false}
        onKeyInput={handleKey}
      />,
    )

    expect(screen.getByTestId('multiplayer-typing-panel')).toBeInTheDocument()
    expect(screen.getByTestId('passage-display')).toBeInTheDocument()

    // Trigger keypress
    fireEvent.keyDown(window, { key: 'S' })
    expect(handleKey).toHaveBeenCalledWith('S')
  })

  it('4. displays strict error warning banner when blocked', () => {
    render(
      <MultiplayerTypingPanel
        passage={mockPassage}
        cursorIndex={5}
        isBlocked={true}
        isFinished={false}
        disabled={false}
        onKeyInput={vi.fn()}
      />,
    )

    expect(screen.getByTestId('strict-error-banner')).toBeInTheDocument()
    expect(screen.getByTestId('strict-error-banner')).toHaveTextContent(/Backspace/)
  })

  it('5. renders LiveRaceStandings with ranks, speeds and progress', () => {
    render(<LiveRaceStandings players={mockPlayers} currentUserId="p1" />)
    expect(screen.getByTestId('live-standings-card')).toBeInTheDocument()
    expect(screen.getByTestId('standing-row-p1')).toBeInTheDocument()
    expect(screen.getByTestId('standing-row-p2')).toBeInTheDocument()
  })

  it('6. renders MultiplayerRaceResults standings and return button', () => {
    const handleReturn = vi.fn()
    const finishedPlayers: AuthoritativePlayerState[] = [
      {
        ...mockPlayers[0],
        isFinished: true,
        finalRank: 1,
      },
      {
        ...mockPlayers[1],
        isFinished: true,
        finalRank: 2,
      },
    ]

    render(
      <MultiplayerRaceResults
        players={finishedPlayers}
        currentUserId="p1"
        onReturnToLobby={handleReturn}
      />,
    )

    expect(screen.getByTestId('multiplayer-race-results')).toBeInTheDocument()
    expect(screen.getByText('Position: #1')).toBeInTheDocument()
    const returnBtn = screen.getByTestId('return-to-lobby-btn')
    fireEvent.click(returnBtn)
    expect(handleReturn).toHaveBeenCalled()
  })
})
