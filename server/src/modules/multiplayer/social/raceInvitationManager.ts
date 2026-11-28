import crypto from 'crypto'
import type { RaceInvitationSummary } from './social.types.js'

export const INVITATION_EXPIRATION_MS = 60 * 1000 // 60 seconds

export interface InternalInvitation extends RaceInvitationSummary {
  timer: NodeJS.Timeout | null
}

export type InvitationResult<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } }

/**
 * Authoritative in-memory Race Invitation Manager.
 * Handles lifecycle: pending -> accepted | declined | expired | cancelled | invalidated.
 * Ensures single-use atomicity, server-enforced 60s expiration, rate-limiting, and room validation.
 */
export class RaceInvitationManager {
  private invitationsById = new Map<string, InternalInvitation>()
  private invitationsByRecipient = new Map<string, Set<string>>() // recipientId -> Set<invitationId>
  private invitationsBySender = new Map<string, Set<string>>() // senderId -> Set<invitationId>
  private roomInvitations = new Map<string, Set<string>>() // roomId -> Set<invitationId>

  createInvitation(
    sender: { id: string; username: string; displayName: string; avatar: string },
    recipient: { id: string; username: string },
    room: { id: string; code: string; name: string },
    onExpired?: (invitation: RaceInvitationSummary) => void,
  ): InvitationResult<RaceInvitationSummary> {
    // 1. Check duplicate pending invitation from same sender to same recipient for same room
    const existing = this.findPending(sender.id, recipient.id, room.id)
    if (existing) {
      return {
        success: false,
        error: { code: 'DUPLICATE_INVITATION', message: 'An active invitation to this friend is already pending.' },
      }
    }

    // 2. Sender rate limiting: max 5 active outgoing invitations per sender
    const senderPending = this.getPendingBySender(sender.id)
    if (senderPending.length >= 5) {
      return {
        success: false,
        error: { code: 'RATE_LIMITED', message: 'Too many pending invitations sent. Please wait for responses.' },
      }
    }

    const id = crypto.randomUUID()
    const now = Date.now()
    const expiresAt = now + INVITATION_EXPIRATION_MS

    let timer: NodeJS.Timeout | null = null
    if (onExpired) {
      timer = setTimeout(() => {
        const inv = this.invitationsById.get(id)
        if (inv && inv.state === 'pending') {
          inv.state = 'expired'
          onExpired(this.summarize(inv))
        }
      }, INVITATION_EXPIRATION_MS)
    }

    const invitation: InternalInvitation = {
      id,
      senderId: sender.id,
      senderUsername: sender.username,
      senderDisplayName: sender.displayName,
      senderAvatar: sender.avatar,
      recipientId: recipient.id,
      recipientUsername: recipient.username,
      roomId: room.id,
      roomCode: room.code,
      roomName: room.name,
      state: 'pending',
      createdAt: now,
      expiresAt,
      timer,
    }

    this.invitationsById.set(id, invitation)

    if (!this.invitationsByRecipient.has(recipient.id)) {
      this.invitationsByRecipient.set(recipient.id, new Set())
    }
    this.invitationsByRecipient.get(recipient.id)!.add(id)

    if (!this.invitationsBySender.has(sender.id)) {
      this.invitationsBySender.set(sender.id, new Set())
    }
    this.invitationsBySender.get(sender.id)!.add(id)

    if (!this.roomInvitations.has(room.id)) {
      this.roomInvitations.set(room.id, new Set())
    }
    this.roomInvitations.get(room.id)!.add(id)

    return { success: true, data: this.summarize(invitation) }
  }

  getInvitation(id: string): RaceInvitationSummary | null {
    const inv = this.invitationsById.get(id)
    return inv ? this.summarize(inv) : null
  }

  getPendingForRecipient(recipientId: string): RaceInvitationSummary[] {
    const ids = this.invitationsByRecipient.get(recipientId)
    if (!ids) return []
    const now = Date.now()
    const result: RaceInvitationSummary[] = []
    for (const id of ids) {
      const inv = this.invitationsById.get(id)
      if (inv && inv.state === 'pending') {
        if (inv.expiresAt <= now) {
          inv.state = 'expired'
        } else {
          result.push(this.summarize(inv))
        }
      }
    }
    return result
  }

  getPendingBySender(senderId: string): RaceInvitationSummary[] {
    const ids = this.invitationsBySender.get(senderId)
    if (!ids) return []
    const now = Date.now()
    const result: RaceInvitationSummary[] = []
    for (const id of ids) {
      const inv = this.invitationsById.get(id)
      if (inv && inv.state === 'pending') {
        if (inv.expiresAt <= now) {
          inv.state = 'expired'
        } else {
          result.push(this.summarize(inv))
        }
      }
    }
    return result
  }

  respond(
    invitationId: string,
    recipientId: string,
    action: 'accept' | 'decline',
  ): InvitationResult<RaceInvitationSummary> {
    const inv = this.invitationsById.get(invitationId)
    if (!inv) {
      return { success: false, error: { code: 'INVITATION_NOT_FOUND', message: 'Invitation does not exist.' } }
    }

    if (inv.recipientId !== recipientId) {
      return { success: false, error: { code: 'UNAUTHORIZED', message: 'You are not the recipient of this invitation.' } }
    }

    if (inv.state !== 'pending') {
      return {
        success: false,
        error: { code: 'INVITATION_NOT_PENDING', message: `Invitation is already ${inv.state}.` },
      }
    }

    if (Date.now() >= inv.expiresAt) {
      inv.state = 'expired'
      return { success: false, error: { code: 'INVITATION_EXPIRED', message: 'Invitation has expired.' } }
    }

    if (inv.timer) {
      clearTimeout(inv.timer)
      inv.timer = null
    }

    inv.state = action === 'accept' ? 'accepted' : 'declined'
    return { success: true, data: this.summarize(inv) }
  }

  cancelBySender(invitationId: string, senderId: string): InvitationResult<RaceInvitationSummary> {
    const inv = this.invitationsById.get(invitationId)
    if (!inv) {
      return { success: false, error: { code: 'INVITATION_NOT_FOUND', message: 'Invitation does not exist.' } }
    }
    if (inv.senderId !== senderId) {
      return { success: false, error: { code: 'UNAUTHORIZED', message: 'Only the sender can cancel this invitation.' } }
    }
    if (inv.state !== 'pending') {
      return { success: false, error: { code: 'INVITATION_NOT_PENDING', message: `Invitation is already ${inv.state}.` } }
    }

    if (inv.timer) {
      clearTimeout(inv.timer)
      inv.timer = null
    }

    inv.state = 'cancelled'
    return { success: true, data: this.summarize(inv) }
  }

  /**
   * Invalidates all pending invitations for a specific room (e.g. when room closes or race launches).
   */
  invalidateForRoom(roomId: string, _reason: 'ROOM_CLOSED' | 'RACE_STARTED'): RaceInvitationSummary[] {
    const ids = this.roomInvitations.get(roomId)
    if (!ids) return []
    const affected: RaceInvitationSummary[] = []
    for (const id of ids) {
      const inv = this.invitationsById.get(id)
      if (inv && inv.state === 'pending') {
        if (inv.timer) clearTimeout(inv.timer)
        inv.state = 'invalidated'
        affected.push(this.summarize(inv))
      }
    }
    return affected
  }

  private findPending(senderId: string, recipientId: string, roomId: string): InternalInvitation | null {
    const ids = this.invitationsBySender.get(senderId)
    if (!ids) return null
    const now = Date.now()
    for (const id of ids) {
      const inv = this.invitationsById.get(id)
      if (
        inv &&
        inv.recipientId === recipientId &&
        inv.roomId === roomId &&
        inv.state === 'pending' &&
        inv.expiresAt > now
      ) {
        return inv
      }
    }
    return null
  }

  private summarize(inv: InternalInvitation): RaceInvitationSummary {
    return {
      id: inv.id,
      senderId: inv.senderId,
      senderUsername: inv.senderUsername,
      senderDisplayName: inv.senderDisplayName,
      senderAvatar: inv.senderAvatar,
      recipientId: inv.recipientId,
      recipientUsername: inv.recipientUsername,
      roomId: inv.roomId,
      roomCode: inv.roomCode,
      roomName: inv.roomName,
      state: inv.state,
      createdAt: inv.createdAt,
      expiresAt: inv.expiresAt,
    }
  }
}

export const raceInvitationManager = new RaceInvitationManager()
