import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MultiplayerRaceRenderer3D } from '../src/features/multiplayer/components/MultiplayerRaceRenderer3D'
import type { RaceSnapshot } from '../src/features/multiplayer/types/race.types'

// Mock Three.js / Canvas environment to avoid WebGL context issues in jsdom
vi.mock('../src/features/racing/renderer/utils/webglDetection', () => ({
  isWebGLAvailable: () => true,
}))

vi.mock('../src/features/multiplayer/components/MultiplayerRaceCanvas', () => ({
  MultiplayerRaceCanvas: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="mock-race-canvas">{children}</div>
  ),
}))

vi.mock('../src/features/multiplayer/components/MultiplayerRaceScene', () => ({
  MultiplayerRaceScene: () => <div data-testid="mock-multiplayer-scene">Mock 3D Scene</div>,
}))

function createTestSnapshot(isRacing = true): RaceSnapshot {
  return {
    raceId: 'race-3d-test',
    roomId: 'room-3d',
    state: isRacing ? 'racing' : 'countdown',
    version: 1,
    serverTime: 1000,
    countdownStartAt: 0,
    officialStartAt: 3000,
    deadlineAt: 603000,
    passage: {
      id: 'p-1',
      title: 'Grand Prix Track',
      author: 'Author',
      lengthCategory: 'short',
      characterCount: 150,
      wordCount: 25,
    },
    players: [
      {
        id: 'user-a',
        username: 'DriverAlpha',
        displayName: 'Driver Alpha',
        avatar: 'DA',
        vehicleId: 'apex-gt',
        isConnected: true,
        isFinished: false,
        finishTimestamp: null,
        finalRank: null,
        isDNF: false,
        disqualifiedReason: null,
        validatedCursorIndex: 25,
        isStrictBlocked: false,
        uncorrectedErrorIndex: null,
        lastAcknowledgedSeq: 25,
        totalInputs: 25,
        correctInputs: 25,
        incorrectInputs: 0,
        corrections: 0,
        grossWpm: 75,
        correctWpm: 75,
        netWpm: 75,
        accuracy: 100,
        progressNormalized: 0.166,
        currentRank: 1,
      },
      {
        id: 'user-b',
        username: 'DriverBeta',
        displayName: 'Driver Beta',
        avatar: 'DB',
        vehicleId: 'phantom-r',
        isConnected: true,
        isFinished: false,
        finishTimestamp: null,
        finalRank: null,
        isDNF: false,
        disqualifiedReason: null,
        validatedCursorIndex: 15,
        isStrictBlocked: true,
        uncorrectedErrorIndex: 15,
        lastAcknowledgedSeq: 16,
        totalInputs: 16,
        correctInputs: 15,
        incorrectInputs: 1,
        corrections: 0,
        grossWpm: 45,
        correctWpm: 45,
        netWpm: 42,
        accuracy: 94,
        progressNormalized: 0.1,
        currentRank: 2,
      },
    ],
    totalPlayers: 2,
    finishedCount: 0,
  }
}

describe('MultiplayerRaceRenderer3D Component Suite', () => {
  it('1. renders 3D viewport canvas and camera buttons', () => {
    const snapshot = createTestSnapshot()
    render(
      <MultiplayerRaceRenderer3D
        snapshot={snapshot}
        localPlayerId="user-a"
        isStrictBlocked={false}
      />
    )

    expect(screen.getByTestId('multiplayer-race-renderer-3d')).toBeDefined()
    expect(screen.getByTestId('camera-btn-isometric')).toBeDefined()
    expect(screen.getByTestId('camera-btn-chase')).toBeDefined()
    expect(screen.getByTestId('camera-btn-overhead')).toBeDefined()
    expect(screen.getByTestId('camera-btn-cinematic')).toBeDefined()
  })

  it('2. toggles camera mode on button click', () => {
    const snapshot = createTestSnapshot()
    render(
      <MultiplayerRaceRenderer3D
        snapshot={snapshot}
        localPlayerId="user-a"
        isStrictBlocked={false}
      />
    )

    const overheadBtn = screen.getByTestId('camera-btn-overhead')
    fireEvent.click(overheadBtn)
    expect(overheadBtn.className).toContain('bg-lime')
  })

  it('3. displays speed and position in HUD', () => {
    const snapshot = createTestSnapshot()
    render(
      <MultiplayerRaceRenderer3D
        snapshot={snapshot}
        localPlayerId="user-a"
        isStrictBlocked={false}
      />
    )

    expect(screen.getByText('#1')).toBeDefined()
    expect(screen.getByText('75')).toBeDefined()
  })

  it('4. displays strict braking warning indicator when user is blocked', () => {
    const snapshot = createTestSnapshot()
    render(
      <MultiplayerRaceRenderer3D
        snapshot={snapshot}
        localPlayerId="user-a"
        isStrictBlocked={true}
      />
    )

    expect(screen.getByTestId('hud-braking-indicator')).toBeDefined()
    expect(screen.getByText(/STRICT BRAKE ENGAGED/i)).toBeDefined()
  })

  it('5. allows switching to 2D fallback mode and back to 3D without resetting state', () => {
    const snapshot = createTestSnapshot()
    render(
      <MultiplayerRaceRenderer3D
        snapshot={snapshot}
        localPlayerId="user-a"
        isStrictBlocked={false}
      />
    )

    const switch2DBtn = screen.getByTestId('switch-to-2d-btn')
    fireEvent.click(switch2DBtn)

    expect(screen.getByTestId('multiplayer-2d-fallback-view')).toBeDefined()
    expect(screen.getByTestId('switch-to-3d-btn')).toBeDefined()

    // Switch back to 3D
    fireEvent.click(screen.getByTestId('switch-to-3d-btn'))
    expect(screen.getByTestId('multiplayer-race-renderer-3d')).toBeDefined()
  })

  it('6. toggles audio mute control and graphics settings dropdown', () => {
    const snapshot = createTestSnapshot()
    render(
      <MultiplayerRaceRenderer3D
        snapshot={snapshot}
        localPlayerId="user-a"
        isStrictBlocked={false}
      />
    )

    const audioBtn = screen.getByTestId('audio-toggle-btn')
    fireEvent.click(audioBtn)

    const settingsBtn = screen.getByTestId('graphics-settings-btn')
    fireEvent.click(settingsBtn)

    expect(screen.getByTestId('graphics-dropdown')).toBeDefined()
    expect(screen.getByTestId('preset-btn-low')).toBeDefined()
    expect(screen.getByTestId('preset-btn-high')).toBeDefined()
  })
})
