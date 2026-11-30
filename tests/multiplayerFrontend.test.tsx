import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { MultiplayerEntryPage } from '../src/pages/MultiplayerEntryPage'
import { socketClientService } from '../src/features/multiplayer/services/socketClient'
import * as authHook from '../src/features/auth/hooks/useAuth'

describe('Multiplayer Frontend Networking & UI Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    socketClientService.disconnect('TEST_RESET')
  })

  afterEach(() => {
    socketClientService.disconnect('TEST_RESET')
  })

  it('1. renders guest barrier screen when user is unauthenticated and does not connect socket', () => {
    vi.spyOn(authHook, 'useAuth').mockReturnValue({
      user: null,
      profile: null,
      preferences: null,
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      handleGoogleAuth: vi.fn(),
      refreshUser: vi.fn(),
      updateProfileState: vi.fn(),
    })

    const connectSpy = vi.spyOn(socketClientService, 'connect')

    render(
      <MemoryRouter>
        <MultiplayerEntryPage />
      </MemoryRouter>,
    )

    expect(screen.getByTestId('guest-barrier-card')).toBeInTheDocument()
    expect(screen.getByText('Sign In Required for Multiplayer')).toBeInTheDocument()
    expect(screen.getByTestId('sign-in-btn')).toBeInTheDocument()
    expect(connectSpy).not.toHaveBeenCalled()
  })

  it('2. renders authenticated racer card, triggers connect, and renders ConnectionStatus', () => {
    vi.spyOn(authHook, 'useAuth').mockReturnValue({
      user: {
        id: 'usr_racer_1',
        email: 'racer1@wordpace.test',
        createdAt: new Date().toISOString(),
      },
      profile: {
        id: 'prf_1',
        userId: 'usr_racer_1',
        username: 'speeddemon',
        displayName: 'Speed Demon',
        bio: '',
        avatar: 'apex-predator',
        visibility: 'PUBLIC',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      preferences: null,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      handleGoogleAuth: vi.fn(),
      refreshUser: vi.fn(),
      updateProfileState: vi.fn(),
    })

    const connectSpy = vi.spyOn(socketClientService, 'connect').mockImplementation(() => {
      return {} as any
    })

    render(
      <MemoryRouter>
        <MultiplayerEntryPage />
      </MemoryRouter>,
    )

    expect(screen.getByText('Speed Demon')).toBeInTheDocument()
    expect(screen.getByTestId('connection-status-card')).toBeInTheDocument()
    expect(screen.getByTestId('reconnect-btn')).toBeInTheDocument()
    expect(screen.getByTestId('disconnect-btn')).toBeInTheDocument()
    expect(connectSpy).toHaveBeenCalledWith('usr_racer_1')
  })

  it('3. responds to manual reconnect and disconnect actions', () => {
    vi.spyOn(authHook, 'useAuth').mockReturnValue({
      user: {
        id: 'usr_racer_1',
        email: 'racer1@wordpace.test',
        createdAt: new Date().toISOString(),
      },
      profile: {
        id: 'prf_1',
        userId: 'usr_racer_1',
        username: 'speeddemon',
        displayName: 'Speed Demon',
        bio: '',
        avatar: 'apex-predator',
        visibility: 'PUBLIC',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      preferences: null,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      handleGoogleAuth: vi.fn(),
      refreshUser: vi.fn(),
      updateProfileState: vi.fn(),
    })

    const connectSpy = vi.spyOn(socketClientService, 'connect').mockImplementation(() => {
      // Simulate socket transition to connected
      (socketClientService as any).setState('connected')
      return {} as any
    })
    const disconnectSpy = vi.spyOn(socketClientService, 'disconnect')

    render(
      <MemoryRouter>
        <MultiplayerEntryPage />
      </MemoryRouter>,
    )

    const disconnectBtn = screen.getByTestId('disconnect-btn')
    expect(disconnectBtn).not.toBeDisabled()
    fireEvent.click(disconnectBtn)
    expect(disconnectSpy).toHaveBeenCalledWith('USER_ACTION')

    const reconnectBtn = screen.getByTestId('reconnect-btn')
    fireEvent.click(reconnectBtn)
    expect(connectSpy).toHaveBeenCalledWith('usr_racer_1')
  })
})
