import { useEffect, useState } from 'react'
import { authApiClient } from '../features/auth/services/authApiClient'
import type { PlayerSummary, FriendRequestItem } from '../features/auth/types/auth.types'

export function FriendsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<PlayerSummary[]>([])
  const [friends, setFriends] = useState<PlayerSummary[]>([])
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestItem[]>([])
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequestItem[]>([])
  const [blockedUsers, setBlockedUsers] = useState<PlayerSummary[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const reloadSocialData = async () => {
    try {
      const [friendsRes, incomingRes, outgoingRes, blockedRes] = await Promise.all([
        authApiClient.getFriends(),
        authApiClient.getIncomingFriendRequests(),
        authApiClient.getOutgoingFriendRequests(),
        authApiClient.getBlockedUsers(),
      ])

      setFriends(friendsRes.friends)
      setIncomingRequests(incomingRes.requests)
      setOutgoingRequests(outgoingRes.requests)
      setBlockedUsers(blockedRes.blocked)
    } catch (err) {
      console.error('Failed to load social infrastructure:', err)
    }
  }

  useEffect(() => {
    let mounted = true
    Promise.all([
      authApiClient.getFriends(),
      authApiClient.getIncomingFriendRequests(),
      authApiClient.getOutgoingFriendRequests(),
      authApiClient.getBlockedUsers(),
    ])
      .then(([friendsRes, incomingRes, outgoingRes, blockedRes]) => {
        if (mounted) {
          setFriends(friendsRes.friends)
          setIncomingRequests(incomingRes.requests)
          setOutgoingRequests(outgoingRes.requests)
          setBlockedUsers(blockedRes.blocked)
        }
      })
      .catch((err) => {
        console.error('Failed to load social infrastructure:', err)
      })

    return () => {
      mounted = false
    }
  }, [])

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return

    setIsSearching(true)
    setStatusMessage(null)
    try {
      const res = await authApiClient.searchPlayers(searchQuery)
      setSearchResults(res.players)
      if (res.players.length === 0) {
        setStatusMessage('No players found matching your query.')
      }
    } catch (err: any) {
      setStatusMessage(err.message || 'Search failed.')
    } finally {
      setIsSearching(false)
    }
  }

  const handleSendRequest = async (targetUserId: string) => {
    try {
      await authApiClient.sendFriendRequest(targetUserId)
      setStatusMessage('Friend request dispatched!')
      reloadSocialData()
    } catch (err: any) {
      setStatusMessage(err.message || 'Failed to send request.')
    }
  }

  const handleRespond = async (requestId: string, action: 'accept' | 'decline') => {
    try {
      await authApiClient.respondFriendRequest(requestId, action)
      reloadSocialData()
    } catch (err: any) {
      console.error('Failed to respond to request:', err)
    }
  }

  const handleCancelRequest = async (requestId: string) => {
    try {
      await authApiClient.cancelFriendRequest(requestId)
      reloadSocialData()
    } catch (err: any) {
      console.error('Failed to cancel request:', err)
    }
  }

  const handleRemoveFriend = async (userId: string) => {
    if (!confirm('Remove this user from your friends list?')) return
    try {
      await authApiClient.removeFriend(userId)
      reloadSocialData()
    } catch (err: any) {
      console.error('Failed to remove friend:', err)
    }
  }

  const handleBlockUser = async (userId: string) => {
    if (!confirm('Block this player? You will no longer receive requests or messages.')) return
    try {
      await authApiClient.blockUser(userId)
      reloadSocialData()
    } catch (err: any) {
      console.error('Failed to block player:', err)
    }
  }

  const handleUnblockUser = async (userId: string) => {
    try {
      await authApiClient.unblockUser(userId)
      reloadSocialData()
    } catch (err: any) {
      console.error('Failed to unblock player:', err)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-8 border-b border-subtle pb-6">
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Player Community & Friends</h1>
        <p className="text-xs text-muted">
          Connect with writers and racers, challenge friends to sprints, and discover players.
        </p>
      </div>

      {statusMessage && (
        <div className="mb-6 rounded-xl border border-lime/30 bg-lime/10 p-3.5 text-xs text-lime">
          {statusMessage}
        </div>
      )}

      {/* Player Discovery Search */}
      <div className="mb-10 rounded-2xl border border-subtle bg-surface p-6 shadow-xl">
        <h2 className="mb-3 font-display text-base font-bold text-white">Find Players</h2>
        <form onSubmit={handleSearch} className="flex gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by username or display name..."
            className="flex-1 rounded-xl border border-subtle bg-midnight px-4 py-2.5 font-body text-sm text-white placeholder-muted/40 focus:border-lime focus:outline-none"
          />
          <button
            type="submit"
            disabled={isSearching}
            className="rounded-xl bg-lime px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-midnight transition-transform hover:scale-105 disabled:opacity-50"
          >
            {isSearching ? 'Searching...' : 'Search'}
          </button>
        </form>

        {searchResults.length > 0 && (
          <div className="mt-4 flex flex-col gap-2 border-t border-subtle pt-4">
            <span className="font-mono text-xs text-muted">Search Results</span>
            {searchResults.map((player) => (
              <div
                key={player.userId}
                className="flex items-center justify-between rounded-xl border border-subtle bg-midnight/50 p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surfaceElevated font-display text-sm font-bold text-lime">
                    {player.displayName.charAt(0)}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-display text-xs font-bold text-white">{player.displayName}</span>
                    <span className="font-mono text-[11px] text-muted">@{player.username}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSendRequest(player.userId)}
                    className="rounded-lg bg-lime/10 border border-lime/30 px-3 py-1 font-display text-xs font-semibold text-lime hover:bg-lime/20 transition-colors"
                  >
                    Add Friend
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBlockUser(player.userId)}
                    className="rounded-lg border border-subtle px-2.5 py-1 text-xs text-muted hover:text-rose-400"
                  >
                    Block
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Grid: Requests & Friends */}
      <div className="grid gap-8 md:grid-cols-2">
        {/* Incoming & Outgoing Requests */}
        <div className="flex flex-col gap-6">
          {/* Incoming */}
          <div className="rounded-2xl border border-subtle bg-surface p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-white">Incoming Requests</h2>
              <span className="font-mono text-xs text-muted">{incomingRequests.length}</span>
            </div>

            {incomingRequests.length === 0 ? (
              <p className="text-xs text-muted">No pending friend requests.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {incomingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between rounded-xl border border-subtle bg-midnight/50 p-3"
                  >
                    <div className="flex flex-col">
                      <span className="font-display text-xs font-bold text-white">
                        {req.senderProfile?.displayName || 'Unknown Player'}
                      </span>
                      <span className="font-mono text-[11px] text-muted">
                        @{req.senderProfile?.username || 'player'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleRespond(req.id, 'accept')}
                        className="rounded-lg bg-lime px-3 py-1 font-display text-xs font-bold uppercase text-midnight hover:scale-105"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRespond(req.id, 'decline')}
                        className="rounded-lg border border-subtle px-3 py-1 text-xs text-muted hover:text-white"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Outgoing */}
          {outgoingRequests.length > 0 && (
            <div className="rounded-2xl border border-subtle bg-surface p-6 shadow-xl">
              <h2 className="mb-3 font-display text-base font-bold text-white">Sent Requests</h2>
              <div className="flex flex-col gap-2">
                {outgoingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between rounded-xl border border-subtle bg-midnight/30 p-2.5 text-xs"
                  >
                    <span className="text-muted">
                      Request sent to{' '}
                      <span className="font-bold text-white">
                        @{req.receiverProfile?.username || 'player'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCancelRequest(req.id)}
                      className="text-xs text-muted hover:text-rose-400"
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Active Friends List */}
        <div className="rounded-2xl border border-subtle bg-surface p-6 shadow-xl">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white">Friends ({friends.length})</h2>
          </div>

          {friends.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted">
              You haven&apos;t added any friends yet. Use the search tool above to find racers!
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {friends.map((friend) => (
                <div
                  key={friend.userId}
                  className="flex items-center justify-between rounded-xl border border-subtle bg-midnight/40 p-3.5 transition-colors hover:bg-midnight/70"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surfaceElevated font-display text-sm font-bold text-lime">
                      {friend.displayName.charAt(0)}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-display text-sm font-semibold text-white">
                        {friend.displayName}
                      </span>
                      <span className="font-mono text-xs text-muted">@{friend.username}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRemoveFriend(friend.userId)}
                      className="rounded-lg border border-subtle px-2.5 py-1 text-xs text-muted hover:text-rose-400"
                      title="Remove Friend"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Blocked Users Section */}
      {blockedUsers.length > 0 && (
        <div className="mt-8 rounded-2xl border border-subtle bg-surface p-6">
          <h2 className="mb-3 font-display text-base font-bold text-muted">Blocked Players</h2>
          <div className="flex flex-wrap gap-2">
            {blockedUsers.map((b) => (
              <div
                key={b.userId}
                className="flex items-center gap-2 rounded-lg border border-subtle bg-midnight px-3 py-1.5 text-xs text-muted"
              >
                <span>@{b.username}</span>
                <button
                  type="button"
                  onClick={() => handleUnblockUser(b.userId)}
                  className="text-lime hover:underline"
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
