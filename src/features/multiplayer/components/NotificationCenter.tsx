import type { AppNotification } from '../types/social.types'

interface NotificationCenterProps {
  notifications: AppNotification[]
  unreadCount: number
  onMarkRead: (id: string) => void
  onMarkAllRead: () => void
  onClose: () => void
}

export function NotificationCenter({
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  onClose,
}: NotificationCenterProps) {
  return (
    <div
      data-testid="notification-center-panel"
      className="absolute right-0 top-12 z-50 w-80 md:w-96 bg-[#151517] border border-[#2A2A2E] rounded-xl shadow-2xl p-4 animate-fade-in"
    >
      <div className="flex items-center justify-between pb-3 border-b border-[#2A2A2E] mb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-white text-xs font-semibold tracking-wider uppercase font-display">Notifications</h3>
          {unreadCount > 0 && (
            <span className="bg-lime-500/20 text-lime-400 text-[10px] px-1.5 py-0.5 rounded-full border border-lime-500/30">
              {unreadCount} new
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={onMarkAllRead}
              className="text-[11px] text-zinc-400 hover:text-white transition"
            >
              Mark all read
            </button>
          )}
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-white text-xs px-1.5 py-0.5"
          >
            ✕
          </button>
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-8 text-zinc-500 text-xs">No notifications yet.</div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {notifications.map((item) => (
            <div
              key={item.id}
              onClick={() => onMarkRead(item.id)}
              className={`p-3 rounded-lg border text-left cursor-pointer transition ${
                item.read
                  ? 'bg-[#1C1C1F]/50 border-zinc-900/60 text-zinc-400'
                  : 'bg-[#1C1C1F] border-[#2A2A2E] text-white'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold">{item.title}</span>
                <span className="text-[10px] text-zinc-500">
                  {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-xs text-[#999999] leading-relaxed">{item.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
