import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { MultiplayerLobby } from '../src/features/multiplayer/components/MultiplayerLobby'
import { CreateRoomDialog } from '../src/features/multiplayer/components/CreateRoomDialog'
import { JoinRoomDialog } from '../src/features/multiplayer/components/JoinRoomDialog'
import type { RoomSnapshot } from '../src/features/multiplayer/types/room.types'

const mockRoom: RoomSnapshot = {
  id: 'room-123',
  code: 'WP9X7K',
  name: 'Apex Grand Prix',
  hostId: 'user-host',
  type: 'private',
  state: 'waiting',
  version: 1,
  settings: {
    category: 'general',
    length: 'medium',
    difficulty: 'medium',
    maxPlayers: 4,
  },
  members: [
    {
      id: 'user-host',
      username: 'driverA',
      displayName: 'Driver Alpha',
      avatar: 'DA',
      vehicleId: 'apex-gt',
      isReady: false,
      isConnected: true,
      isHost: true,
      joinedAt: 1000,
    },
    {
      id: 'user-guest',
      username: 'driverB',
      displayName: 'Driver Beta',
      avatar: 'DB',
      vehicleId: 'phantom-r',
      isReady: true,
      isConnected: true,
      isHost: false,
      joinedAt: 1005,
    },
  ],
  createdAt: 1000,
  updatedAt: 1005,
}

describe('Multiplayer Lobby Components Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('1. renders MultiplayerLobby with slots, host badge, vehicle badges, and ready indicators', () => {
    render(
      <MemoryRouter>
        <MultiplayerLobby
          room={mockRoom}
          currentUserId="user-host"
          onToggleReady={vi.fn()}
          onSelectVehicle={vi.fn()}
          onUpdateSettings={vi.fn()}
          onKickMember={vi.fn()}
          onLeaveRoom={vi.fn()}
        />
      </MemoryRouter>,
    )

    expect(screen.getByTestId('lobby-room-name')).toHaveTextContent('Apex Grand Prix')
    expect(screen.getByTestId('room-code-display')).toHaveTextContent('WP9X7K')
    expect(screen.getByTestId('host-badge')).toBeInTheDocument()
    expect(screen.getByTestId('player-slot-user-host')).toBeInTheDocument()
    expect(screen.getByTestId('player-slot-user-guest')).toBeInTheDocument()
    expect(screen.getByTestId('player-slot-empty-3')).toBeInTheDocument()
    expect(screen.getByTestId('player-slot-empty-4')).toBeInTheDocument()
  })

  it('2. allows host to kick guest member and prompts confirmation modal before leaving room', async () => {
    const handleKick = vi.fn().mockResolvedValue(undefined)
    const handleLeave = vi.fn().mockResolvedValue(undefined)

    render(
      <MemoryRouter>
        <MultiplayerLobby
          room={mockRoom}
          currentUserId="user-host"
          onToggleReady={vi.fn()}
          onSelectVehicle={vi.fn()}
          onUpdateSettings={vi.fn()}
          onKickMember={handleKick}
          onLeaveRoom={handleLeave}
        />
      </MemoryRouter>,
    )

    const kickBtn = screen.getByTestId('kick-btn-user-guest')
    expect(kickBtn).toBeInTheDocument()
    fireEvent.click(kickBtn)
    expect(handleKick).toHaveBeenCalledWith('user-guest')

    const leaveBtn = screen.getByTestId('leave-room-btn')
    fireEvent.click(leaveBtn)
    // Host should see confirmation modal explaining room closure
    expect(screen.getByTestId('host-close-room-modal')).toBeInTheDocument()
    expect(handleLeave).not.toHaveBeenCalled()

    // Confirm close
    const confirmBtn = screen.getByTestId('confirm-close-room-btn')
    fireEvent.click(confirmBtn)
    expect(handleLeave).toHaveBeenCalled()
  })

  it('2b. allows non-host member to leave room directly without close modal', async () => {
    const handleLeave = vi.fn().mockResolvedValue(undefined)

    render(
      <MemoryRouter>
        <MultiplayerLobby
          room={mockRoom}
          currentUserId="user-guest"
          onToggleReady={vi.fn()}
          onSelectVehicle={vi.fn()}
          onUpdateSettings={vi.fn()}
          onKickMember={vi.fn()}
          onLeaveRoom={handleLeave}
        />
      </MemoryRouter>,
    )

    const leaveBtn = screen.getByTestId('leave-room-btn')
    fireEvent.click(leaveBtn)
    expect(screen.queryByTestId('host-close-room-modal')).not.toBeInTheDocument()
    expect(handleLeave).toHaveBeenCalled()
  })

  it('3. handles CreateRoomDialog validation and form submission', async () => {
    const handleCreate = vi.fn().mockResolvedValue(undefined)
    const handleClose = vi.fn()

    render(
      <CreateRoomDialog
        isOpen={true}
        onClose={handleClose}
        onCreate={handleCreate}
      />,
    )

    expect(screen.getByTestId('create-room-modal')).toBeInTheDocument()
    const nameInput = screen.getByTestId('room-name-input')
    fireEvent.change(nameInput, { target: { value: 'Formula Wordpace' } })

    const categorySelect = screen.getByTestId('category-select')
    fireEvent.change(categorySelect, { target: { value: 'technology' } })

    const submitBtn = screen.getByTestId('confirm-create-room-btn')
    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(handleCreate).toHaveBeenCalledWith({
        name: 'Formula Wordpace',
        settings: expect.objectContaining({
          category: 'technology',
          maxPlayers: 4,
        }),
      })
      expect(handleClose).toHaveBeenCalled()
    })
  })

  it('4. handles JoinRoomDialog 6-character code formatting and submission', async () => {
    const handleJoin = vi.fn().mockResolvedValue(undefined)
    const handleClose = vi.fn()

    render(
      <JoinRoomDialog
        isOpen={true}
        initialCode="wp9x7k"
        onClose={handleClose}
        onJoin={handleJoin}
      />,
    )

    expect(screen.getByTestId('join-room-modal')).toBeInTheDocument()
    const codeInput = screen.getByTestId('join-room-code-input')
    expect(codeInput).toHaveValue('WP9X7K')

    const submitBtn = screen.getByTestId('confirm-join-room-btn')
    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(handleJoin).toHaveBeenCalledWith('WP9X7K')
      expect(handleClose).toHaveBeenCalled()
    })
  })

  it('5. triggers ready toggle and vehicle selection', async () => {
    const handleToggleReady = vi.fn().mockResolvedValue(undefined)
    const handleSelectVehicle = vi.fn().mockResolvedValue(undefined)

    render(
      <MemoryRouter>
        <MultiplayerLobby
          room={mockRoom}
          currentUserId="user-host"
          onToggleReady={handleToggleReady}
          onSelectVehicle={handleSelectVehicle}
          onUpdateSettings={vi.fn()}
          onKickMember={vi.fn()}
          onLeaveRoom={vi.fn()}
        />
      </MemoryRouter>,
    )

    const readyBtn = screen.getByTestId('ready-toggle-btn')
    fireEvent.click(readyBtn)
    expect(handleToggleReady).toHaveBeenCalledWith(true)

    const vehicleOption = screen.getByTestId('vehicle-option-phantom-r')
    fireEvent.click(vehicleOption)
    expect(handleSelectVehicle).toHaveBeenCalledWith('phantom-r')
  })
})
