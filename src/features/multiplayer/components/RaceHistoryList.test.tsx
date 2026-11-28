import { render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { RaceHistoryList } from './RaceHistoryList'

describe('RaceHistoryList Component Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('1. renders loading indicator initially', () => {
    // Mock pending fetch
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise(() => {}))
    render(<RaceHistoryList />)
    expect(screen.getByText(/Loading verified races/i)).toBeInTheDocument()
  })

  it('2. renders completed multiplayer race history when data returns', async () => {
    const mockRaces = [
      {
        race: {
          id: 'race-123',
          roomId: 'room-1',
          raceType: 'PRIVATE_ROOM',
          passageId: 'psg-1',
          passageTitle: 'Speed of Thought',
          passageAuthor: 'Ada Lovelace',
          passageLength: 'short',
          passageWordCount: 25,
          passageText: 'Analytical engine weaves algebraic patterns just as the Jacquard loom weaves flowers and leaves.',
          totalParticipants: 4,
          finishedCount: 4,
          durationMs: 14000,
          startedAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
          persistenceStatus: 'SAVED',
          persistenceError: null,
          retryCount: 0,
        },
        participant: {
          id: 'part-1',
          raceId: 'race-123',
          userId: 'user-me',
          username: 'cyber_racer',
          displayName: 'Cyber Racer',
          avatar: 'avatar-cyber-lime',
          vehicleId: 'apex-gt',
          rank: 1,
          finishTimeMs: 14000,
          grossWpm: 95,
          correctWpm: 95,
          netWpm: 95,
          accuracy: 100,
          totalInputs: 90,
          correctInputs: 90,
          incorrectInputs: 0,
          corrections: 0,
          isDNF: false,
          disqualifiedReason: null,
          integrityStatus: 'SERVER_VALIDATED',
          cheatFlags: [],
          createdAt: new Date().toISOString(),
        },
        participantsCount: 4,
      },
    ]

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: mockRaces,
        pagination: { total: 1, limit: 5, offset: 0, hasMore: false },
      }),
    } as Response)

    render(<RaceHistoryList />)

    await waitFor(() => {
      expect(screen.getByText('Speed of Thought')).toBeInTheDocument()
    })

    expect(screen.getByText(/P1 \/ 4/i)).toBeInTheDocument()
    expect(screen.getByText(/95/i)).toBeInTheDocument()
    expect(screen.getByText(/✓ server_validated/i)).toBeInTheDocument()
  })

  it('3. handles empty history gracefully', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: [],
        pagination: { total: 0, limit: 5, offset: 0, hasMore: false },
      }),
    } as Response)

    render(<RaceHistoryList />)

    await waitFor(() => {
      expect(screen.getByText(/No competitive multiplayer races recorded yet/i)).toBeInTheDocument()
    })
  })
})
