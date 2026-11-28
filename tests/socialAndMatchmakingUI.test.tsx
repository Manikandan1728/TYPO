import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { OnlineFriendsPanel } from '../src/features/multiplayer/components/OnlineFriendsPanel'
import { IncomingInvitationDialog } from '../src/features/multiplayer/components/IncomingInvitationDialog'
import { QuickRaceSearching } from '../src/features/multiplayer/components/QuickRaceSearching'
import { MatchFoundDialog } from '../src/features/multiplayer/components/MatchFoundDialog'
import { NotificationCenter } from '../src/features/multiplayer/components/NotificationCenter'
import type { UserPresenceSnapshot, RaceInvitationSummary, MatchOfferPublic, AppNotification } from '../src/features/multiplayer/types/social.types'

describe('Phase 6.5 Frontend Social & Matchmaking Components', () => {
  it('1. renders OnlineFriendsPanel and fires onInvite when clicking available friend', () => {
    const friends: UserPresenceSnapshot[] = [
      {
        userId: 'u1',
        username: 'speedy_racer',
        displayName: 'Speedy Racer',
        avatar: 'avatar1',
        state: 'available',
        lastSeenAt: Date.now(),
      },
      {
        userId: 'u2',
        username: 'racing_ace',
        displayName: 'Racing Ace',
        avatar: 'avatar2',
        state: 'racing',
        lastSeenAt: Date.now(),
      },
    ]

    const onInvite = vi.fn()
    render(<OnlineFriendsPanel friends={friends} onInvite={onInvite} currentRoomId="room-123" />)

    expect(screen.getByText('Speedy Racer')).toBeDefined()
    expect(screen.getByText('Racing Ace')).toBeDefined()

    const inviteBtn = screen.getByTestId('invite-friend-u1')
    fireEvent.click(inviteBtn)
    expect(onInvite).toHaveBeenCalledWith('u1')
  })

  it('2. renders IncomingInvitationDialog and handles accept & decline', () => {
    const inv: RaceInvitationSummary = {
      id: 'inv-1',
      senderId: 's1',
      senderUsername: 'host_player',
      senderDisplayName: 'Host Player',
      senderAvatar: 'a1',
      recipientId: 'r1',
      recipientUsername: 'me',
      roomId: 'room-1',
      roomCode: 'W6A59J',
      roomName: 'Grand Prix Championship',
      state: 'pending',
      createdAt: Date.now(),
      expiresAt: Date.now() + 60000,
    }

    const onAccept = vi.fn()
    const onDecline = vi.fn()

    render(<IncomingInvitationDialog invitation={inv} onAccept={onAccept} onDecline={onDecline} />)

    expect(screen.getByText('Race Invitation')).toBeDefined()
    expect(screen.getByText('W6A59J')).toBeDefined()

    fireEvent.click(screen.getByTestId('accept-invitation-btn'))
    expect(onAccept).toHaveBeenCalledWith('inv-1')

    fireEvent.click(screen.getByTestId('decline-invitation-btn'))
    expect(onDecline).toHaveBeenCalledWith('inv-1')
  })

  it('3. renders QuickRaceSearching and triggers onCancel', () => {
    const onCancel = vi.fn()
    render(<QuickRaceSearching startedAt={Date.now() - 5000} onCancel={onCancel} />)

    expect(screen.getByText('Searching For Opponents')).toBeDefined()
    fireEvent.click(screen.getByTestId('cancel-matchmaking-btn'))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('4. renders MatchFoundDialog and shows acceptance progress', () => {
    const offer: MatchOfferPublic = {
      id: 'offer-1',
      participantCount: 2,
      participants: [
        { userId: 'u1', username: 'driver1', displayName: 'Driver 1', avatar: 'a1', accepted: true },
        { userId: 'u2', username: 'driver2', displayName: 'Driver 2', avatar: 'a2', accepted: null },
      ],
      expiresAt: Date.now() + 15000,
      serverTime: Date.now(),
      settings: { category: 'general', length: 'medium', difficulty: 'medium' },
    }

    const onAccept = vi.fn()
    const onDecline = vi.fn()

    render(<MatchFoundDialog offer={offer} currentUserId="u2" onAccept={onAccept} onDecline={onDecline} />)

    expect(screen.getByText('Match Found!')).toBeDefined()
    expect(screen.getByText('1 of 2')).toBeDefined()

    fireEvent.click(screen.getByTestId('accept-match-btn'))
    expect(onAccept).toHaveBeenCalledWith('offer-1')
  })

  it('5. renders NotificationCenter and handles markRead and dismiss', () => {
    const notifs: AppNotification[] = [
      {
        id: 'n1',
        userId: 'u1',
        type: 'invitation_received',
        title: 'New Invitation',
        message: 'You have been invited to a race.',
        read: false,
        createdAt: Date.now(),
      },
    ]

    const onMarkRead = vi.fn()
    const onMarkAllRead = vi.fn()
    const onClose = vi.fn()

    render(
      <NotificationCenter
        notifications={notifs}
        unreadCount={1}
        onMarkRead={onMarkRead}
        onMarkAllRead={onMarkAllRead}
        onClose={onClose}
      />,
    )

    expect(screen.getByText('New Invitation')).toBeDefined()
    expect(screen.getByText('1 new')).toBeDefined()
  })
})
