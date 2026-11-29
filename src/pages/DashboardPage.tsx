import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../features/auth/hooks/useAuth'
import { authApiClient } from '../features/auth/services/authApiClient'
import { GuestMigrationModal } from '../features/auth/components/GuestMigrationModal'
import { RaceHistoryList } from '../features/multiplayer/components/RaceHistoryList'
import { useGarageStore } from '../features/garage/store/useGarageStore'
import { analyticsApi } from '../features/analytics/services/analyticsApi'
import type { CompetitiveProfile } from '../features/analytics/types/analytics'
import { DIVISION_THRESHOLDS } from '../features/analytics/types/analytics'

export function DashboardPage() {
  const { user, profile } = useAuth()
  const [writingSessions, setWritingSessions] = useState<any[]>([])
  const [typingSessions, setTypingSessions] = useState<any[]>([])
  const [personalRecords, setPersonalRecords] = useState<any[]>([])
  const [friendsCount, setFriendsCount] = useState(0)
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0)
  const [compProfile, setCompProfile] = useState<CompetitiveProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const {
    progression,
    fetchGarageData,
  } = useGarageStore()

  useEffect(() => {
    fetchGarageData()
  }, [fetchGarageData])

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const [writingRes, typingRes, recordsRes, friendsRes, incomingRes, compRes] = await Promise.all([
          authApiClient.getWritingSessions(5, 0).catch(() => ({ sessions: [], total: 0 })),
          authApiClient.getTypingSessions(5, 0).catch(() => ({ sessions: [], total: 0 })),
          authApiClient.getPersonalRecords().catch(() => ({ records: [] })),
          authApiClient.getFriends().catch(() => ({ friends: [] })),
          authApiClient.getIncomingFriendRequests().catch(() => ({ requests: [] })),
          analyticsApi.getCompetitiveProfile().catch(() => null),
        ])

        setWritingSessions(writingRes.sessions)
        setTypingSessions(typingRes.sessions)
        setPersonalRecords(recordsRes.records)
        setFriendsCount(friendsRes.friends.length)
        setPendingRequestsCount(incomingRes.requests.length)
        if (compRes?.profile) {
          setCompProfile(compRes.profile)
        }
      } catch (err) {
        console.error('Failed to load dashboard data:', err)
      } finally {
        setIsLoading(false)
      }
    }

    loadDashboardData()
  }, [])

  const bestNetWpm = personalRecords.find((r) => r.metricType === 'netWpm')?.metricValue || 0

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <GuestMigrationModal />

      {/* Header Greeting */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-subtle pb-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-lime/30 bg-lime/10 font-display text-xl font-bold uppercase text-lime">
            {profile?.displayName?.charAt(0) || user?.email?.charAt(0) || 'W'}
          </div>
          <div className="flex flex-col">
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Welcome back, {profile?.displayName || 'Driver'}
            </h1>
            <span className="font-mono text-xs text-muted">@{profile?.username || 'player'}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/analytics"
            className="rounded-xl border border-lime/40 bg-lime/10 px-3.5 py-2 font-display text-xs font-semibold uppercase text-lime hover:bg-lime/20 transition-colors"
          >
            Performance Lab 📊
          </Link>
          <Link
            to="/leaderboards"
            className="rounded-xl border border-subtle bg-surface px-3.5 py-2 font-display text-xs font-semibold uppercase text-muted hover:text-white transition-colors"
          >
            Leaderboards 🏆
          </Link>
          <Link
            to="/garage"
            className="rounded-xl border border-subtle bg-surface px-3.5 py-2 font-display text-xs font-semibold uppercase text-muted hover:text-white transition-colors"
          >
            Garage 🏎️
          </Link>
          <Link
            to="/arena"
            className="rounded-xl bg-lime px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-midnight transition-transform hover:scale-105"
          >
            Enter Arena
          </Link>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {/* Phase 7: Progression Card */}
        <div className="rounded-2xl border border-lime/30 bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs uppercase text-lime">Level {progression.level}</span>
            <span className="font-mono text-xs text-muted">⚡ {progression.credits}</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-lime">{progression.totalXp}</span>
            <span className="font-mono text-xs text-muted">Total XP</span>
          </div>
          <div className="mt-2 w-full h-1 bg-surfaceElevated rounded-full overflow-hidden">
            <div
              className="h-full bg-lime transition-all duration-300"
              style={{ width: `${progression.progressPercent}%` }}
            />
          </div>
        </div>
        <div className="rounded-2xl border border-subtle bg-surface p-5">
          <span className="font-mono text-xs uppercase text-muted">Personal Best</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-lime">{Math.round(bestNetWpm)}</span>
            <span className="font-mono text-xs text-muted">Net WPM</span>
          </div>
        </div>

        <div className="rounded-2xl border border-subtle bg-surface p-5">
          <span className="font-mono text-xs uppercase text-muted">Completed Essays</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-white">{writingSessions.length}</span>
            <span className="font-mono text-xs text-muted">drafted</span>
          </div>
        </div>

        <div className="rounded-2xl border border-subtle bg-surface p-5">
          <span className="font-mono text-xs uppercase text-muted">Typing Sessions</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-white">{typingSessions.length}</span>
            <span className="font-mono text-xs text-muted">runs</span>
          </div>
        </div>

        <div className="rounded-2xl border border-subtle bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs uppercase text-muted">Friends</span>
            {pendingRequestsCount > 0 && (
              <span className="rounded-full bg-lime/20 px-2 py-0.5 font-mono text-[10px] text-lime">
                {pendingRequestsCount} new
              </span>
            )}
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold text-white">{friendsCount}</span>
            <Link to="/friends" className="text-xs text-lime hover:underline">
              Manage &rarr;
            </Link>
          </div>
        </div>

        {/* Phase 8: Competitive Division Card */}
        <div className="rounded-2xl border border-subtle bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs uppercase text-muted">Division</span>
            <span className={`font-mono text-xs font-bold uppercase ${DIVISION_THRESHOLDS[compProfile?.division || 'GOLD']?.color || 'text-yellow-400'}`}>
              {compProfile?.division || 'GOLD'}
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold text-white">
                {Math.round(compProfile?.rating || 1000)}
              </span>
              <span className="font-mono text-xs text-muted">Elo</span>
            </div>
            <Link to="/analytics" className="text-xs text-lime hover:underline">
              Lab &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* Competitive Multiplayer History */}
      <div className="mb-8">
        <RaceHistoryList />
      </div>

      {/* Main Content Split: Writing & Typing Recent History */}
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Recent Essays */}
        <div className="flex flex-col rounded-3xl border border-subtle bg-surface p-6 shadow-xl">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
              <h2 className="font-display text-base font-bold text-white">Recent Essays</h2>
            </div>
            <Link to="/writing" className="text-xs text-muted hover:text-white">
              Write New &rarr;
            </Link>
          </div>

          {isLoading ? (
            <div className="py-8 text-center text-xs text-muted">Loading writing records...</div>
          ) : writingSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-xs text-muted">No essays saved yet.</p>
              <Link
                to="/writing"
                className="mt-3 rounded-xl border border-subtle bg-surfaceElevated px-3 py-1.5 font-display text-xs text-lime hover:bg-white/5"
              >
                Compose First Essay
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {writingSessions.map((session) => (
                <div
                  key={session.id}
                  className="flex flex-col gap-1 rounded-xl border border-subtle bg-midnight/40 p-3.5 transition-colors hover:bg-midnight/70"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-semibold text-white/90 truncate max-w-[280px]">
                      {session.topic}
                    </span>
                    {session.evaluation && (
                      <span className="rounded-full border border-lime/30 bg-lime/10 px-2 py-0.5 font-mono text-[11px] font-bold text-lime">
                        {Math.round(session.evaluation.overallScore)}%
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span className="capitalize">{session.category}</span>
                    <span className="font-mono">
                      {session.metrics?.wordCount || 0} words &bull;{' '}
                      {new Date(session.completedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Typing Sessions */}
        <div className="flex flex-col rounded-3xl border border-subtle bg-surface p-6 shadow-xl">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-lime" />
              <h2 className="font-display text-base font-bold text-white">Recent Arena Races</h2>
            </div>
            <Link to="/arena" className="text-xs text-muted hover:text-white">
              Race Now &rarr;
            </Link>
          </div>

          {isLoading ? (
            <div className="py-8 text-center text-xs text-muted">Loading racing records...</div>
          ) : typingSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-xs text-muted">No races logged yet.</p>
              <Link
                to="/arena"
                className="mt-3 rounded-xl border border-subtle bg-surfaceElevated px-3 py-1.5 font-display text-xs text-lime hover:bg-white/5"
              >
                Launch First Race
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {typingSessions.map((run) => (
                <div
                  key={run.id}
                  className="flex items-center justify-between rounded-xl border border-subtle bg-midnight/40 p-3.5 transition-colors hover:bg-midnight/70"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-display text-xs font-semibold uppercase tracking-wider text-white">
                      {run.mode === 'race'
                        ? `Sprint vs ${run.raceResult?.difficulty || 'Bots'}`
                        : `${run.mode} Mode`}
                    </span>
                    <span className="font-mono text-[11px] text-muted">
                      Acc: {Math.round(run.accuracy)}% &bull; {new Date(run.completedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {run.raceResult && (
                      <span className="rounded-lg bg-white/5 px-2 py-1 font-mono text-xs text-muted">
                        P{run.raceResult.finishPosition}
                      </span>
                    )}
                    <span className="font-mono text-sm font-bold text-lime">
                      {Math.round(run.netWpm)} WPM
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
