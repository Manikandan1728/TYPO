import { useState, useEffect, useCallback } from 'react'
import { socketClientService } from '../services/socketClient'
import type {
  UserPresenceSnapshot,
  RaceInvitationSummary,
  AppNotification,
  MatchOfferPublic,
  MatchmakingPreferences,
} from '../types/social.types'

export function useSocialMultiplayer() {
  const [friendsPresence, setFriendsPresence] = useState<UserPresenceSnapshot[]>([])
  const [pendingInvitations, setPendingInvitations] = useState<RaceInvitationSummary[]>([])
  const [incomingInvitation, setIncomingInvitation] = useState<RaceInvitationSummary | null>(null)
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [unreadNotificationCount, setUnreadNotificationCount] = useState<number>(0)

  // Matchmaking state
  const [isSearching, setIsSearching] = useState<boolean>(false)
  const [searchStartedAt, setSearchStartedAt] = useState<number | null>(null)
  const [activeOffer, setActiveOffer] = useState<MatchOfferPublic | null>(null)

  // Initial fetch & event listeners
  useEffect(() => {
    let rawSocket = socketClientService.getRawSocket()
    let attachTimer: ReturnType<typeof setInterval> | null = null

    const attachListeners = (s: any) => {
      // 1. Request friends presence
      s.emit('presence:requestFriends', {}, (res: { success: boolean; data?: UserPresenceSnapshot[] }) => {
        if (res && res.success && res.data) {
          setFriendsPresence(res.data)
        }
      })

      // 2. Request pending invitations
      s.emit('invitation:listPending', {}, (res: { success: boolean; data?: RaceInvitationSummary[] }) => {
        if (res && res.success && res.data) {
          setPendingInvitations(res.data)
          if (res.data.length > 0) {
            setIncomingInvitation(res.data[0])
          }
        }
      })

      // 3. Request notifications
      s.emit('notification:list', {}, (res: { success: boolean; data?: AppNotification[]; unreadCount?: number }) => {
        if (res && res.success && res.data) {
          setNotifications(res.data)
          setUnreadNotificationCount(res.unreadCount || 0)
        }
      })

      s.on('presence:changed', onPresenceChanged)
      s.on('invitation:received', onInvitationReceived)
      s.on('invitation:updated', onInvitationUpdated)
      s.on('notification:received', onNotificationReceived)
      s.on('matchmaking:offer', onMatchOffer)
      s.on('matchmaking:matched', onMatchMatched)
      s.on('matchmaking:cancelled', onMatchCancelled)
    }

    const onPresenceChanged = (p: UserPresenceSnapshot) => {
      setFriendsPresence((prev) => {
        const index = prev.findIndex((item) => item.userId === p.userId)
        if (index !== -1) {
          const next = [...prev]
          next[index] = p
          return next
        }
        return [...prev, p]
      })
    }

    const onInvitationReceived = (inv: RaceInvitationSummary) => {
      setIncomingInvitation(inv)
      setPendingInvitations((prev) => [inv, ...prev.filter((i) => i.id !== inv.id)])
    }

    const onInvitationUpdated = (inv: RaceInvitationSummary) => {
      setPendingInvitations((prev) => prev.filter((i) => i.id !== inv.id))
      setIncomingInvitation((prev) => (prev?.id === inv.id ? null : prev))
    }

    const onNotificationReceived = (n: AppNotification) => {
      setNotifications((prev) => [n, ...prev.filter((item) => item.id !== n.id)])
      setUnreadNotificationCount((prev) => prev + 1)
    }

    const onMatchOffer = (offer: MatchOfferPublic) => {
      setIsSearching(false)
      setActiveOffer(offer)
    }

    const onMatchMatched = () => {
      setActiveOffer(null)
      setIsSearching(false)
      setSearchStartedAt(null)
    }

    const onMatchCancelled = () => {
      setActiveOffer(null)
      setIsSearching(false)
      setSearchStartedAt(null)
    }

    if (rawSocket) {
      attachListeners(rawSocket)
    } else {
      attachTimer = setInterval(() => {
        const s = socketClientService.getRawSocket()
        if (s) {
          rawSocket = s
          attachListeners(s)
          if (attachTimer) clearInterval(attachTimer)
        }
      }, 200)
    }

    return () => {
      if (attachTimer) clearInterval(attachTimer)
      if (rawSocket) {
        rawSocket.off('presence:changed', onPresenceChanged)
        rawSocket.off('invitation:received', onInvitationReceived)
        rawSocket.off('invitation:updated', onInvitationUpdated)
        rawSocket.off('notification:received', onNotificationReceived)
        rawSocket.off('matchmaking:offer', onMatchOffer)
        rawSocket.off('matchmaking:matched', onMatchMatched)
        rawSocket.off('matchmaking:cancelled', onMatchCancelled)
      }
    }
  }, [])

  // Send race invitation
  const sendInvitation = useCallback((recipientId: string) => {
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      const socket = socketClientService.getRawSocket()
      if (!socket) return resolve({ success: false, error: 'Not connected' })

      socket.emit('invitation:send', { recipientId }, (res: { success: boolean; error?: { message: string } }) => {
        if (res.success) {
          resolve({ success: true })
        } else {
          resolve({ success: false, error: res.error?.message || 'Failed to send invitation' })
        }
      })
    })
  }, [])

  // Respond to invitation
  const respondInvitation = useCallback((invitationId: string, action: 'accept' | 'decline') => {
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      const socket = socketClientService.getRawSocket()
      if (!socket) return resolve({ success: false, error: 'Not connected' })

      socket.emit('invitation:respond', { invitationId, action }, (res: { success: boolean; error?: { message: string } }) => {
        setIncomingInvitation(null)
        setPendingInvitations((prev) => prev.filter((i) => i.id !== invitationId))
        if (res.success) {
          resolve({ success: true })
        } else {
          resolve({ success: false, error: res.error?.message || 'Failed to respond to invitation' })
        }
      })
    })
  }, [])

  // Join Matchmaking Queue
  const joinQuickRace = useCallback((preferences: MatchmakingPreferences = {}) => {
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      const socket = socketClientService.getRawSocket()
      if (!socket) return resolve({ success: false, error: 'Not connected' })

      socket.emit('matchmaking:join', preferences, (res: { success: boolean; error?: { message: string } }) => {
        if (res.success) {
          setIsSearching(true)
          setSearchStartedAt(Date.now())
          resolve({ success: true })
        } else {
          resolve({ success: false, error: res.error?.message || 'Failed to join queue' })
        }
      })
    })
  }, [])

  // Cancel Matchmaking
  const cancelQuickRace = useCallback(() => {
    const socket = socketClientService.getRawSocket()
    if (socket) {
      socket.emit('matchmaking:cancel', {})
    }
    setIsSearching(false)
    setSearchStartedAt(null)
  }, [])

  // Respond to Match Offer
  const respondMatchOffer = useCallback((offerId: string, accepted: boolean) => {
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      const socket = socketClientService.getRawSocket()
      if (!socket) return resolve({ success: false, error: 'Not connected' })

      socket.emit('matchmaking:respondOffer', { offerId, accepted }, (res: { success: boolean; error?: { message: string } }) => {
        if (!accepted) {
          setActiveOffer(null)
        }
        if (res.success) {
          resolve({ success: true })
        } else {
          resolve({ success: false, error: res.error?.message || 'Failed to respond to offer' })
        }
      })
    })
  }, [])

  // Notification actions
  const markNotificationRead = useCallback((notificationId: string) => {
    const socket = socketClientService.getRawSocket()
    if (socket) socket.emit('notification:markRead', { notificationId })
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n)),
    )
    setUnreadNotificationCount((prev) => Math.max(0, prev - 1))
  }, [])

  const markAllNotificationsRead = useCallback(() => {
    const socket = socketClientService.getRawSocket()
    if (socket) socket.emit('notification:markAllRead', {})
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    setUnreadNotificationCount(0)
  }, [])

  return {
    friendsPresence,
    pendingInvitations,
    incomingInvitation,
    notifications,
    unreadNotificationCount,
    isSearching,
    searchStartedAt,
    activeOffer,
    sendInvitation,
    respondInvitation,
    joinQuickRace,
    cancelQuickRace,
    respondMatchOffer,
    markNotificationRead,
    markAllNotificationsRead,
  }
}
