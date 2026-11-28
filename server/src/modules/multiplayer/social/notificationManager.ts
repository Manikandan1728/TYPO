import crypto from 'crypto'
import type { AppNotification, NotificationType } from './social.types.js'

export const MAX_NOTIFICATIONS_PER_USER = 50

/**
 * Authoritative in-memory Notification Manager.
 * Stores ephemeral and in-app system notifications for connected users.
 * Bounded to 50 items per user to prevent memory leakage.
 */
export class NotificationManager {
  private notificationsByUser = new Map<string, AppNotification[]>()

  pushNotification(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    metadata?: Record<string, unknown>,
  ): AppNotification {
    const notif: AppNotification = {
      id: crypto.randomUUID(),
      userId,
      type,
      title,
      message,
      metadata,
      read: false,
      createdAt: Date.now(),
    }

    if (!this.notificationsByUser.has(userId)) {
      this.notificationsByUser.set(userId, [])
    }

    const list = this.notificationsByUser.get(userId)!
    list.unshift(notif) // Prepend latest

    // Bound memory to MAX_NOTIFICATIONS_PER_USER
    if (list.length > MAX_NOTIFICATIONS_PER_USER) {
      list.length = MAX_NOTIFICATIONS_PER_USER
    }

    return notif
  }

  getNotifications(userId: string): AppNotification[] {
    return this.notificationsByUser.get(userId) || []
  }

  getUnreadCount(userId: string): number {
    const list = this.notificationsByUser.get(userId)
    if (!list) return 0
    return list.filter((n) => !n.read).length
  }

  markRead(userId: string, notificationId: string): boolean {
    const list = this.notificationsByUser.get(userId)
    if (!list) return false
    const item = list.find((n) => n.id === notificationId)
    if (item) {
      item.read = true
      return true
    }
    return false
  }

  markAllRead(userId: string): number {
    const list = this.notificationsByUser.get(userId)
    if (!list) return 0
    let count = 0
    for (const item of list) {
      if (!item.read) {
        item.read = true
        count++
      }
    }
    return count
  }

  dismiss(userId: string, notificationId: string): boolean {
    const list = this.notificationsByUser.get(userId)
    if (!list) return false
    const index = list.findIndex((n) => n.id === notificationId)
    if (index !== -1) {
      list.splice(index, 1)
      return true
    }
    return false
  }

  clearUser(userId: string): void {
    this.notificationsByUser.delete(userId)
  }
}

export const notificationManager = new NotificationManager()
