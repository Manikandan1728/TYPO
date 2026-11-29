import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/hooks/useAuth'
import { authApiClient } from '../features/auth/services/authApiClient'
import { GoogleSignInButton } from '../features/auth/components/GoogleSignInButton'
import type { SessionInfo, AuthMethodsResponse } from '../features/auth/types/auth.types'

const AVATAR_OPTIONS = [
  { id: 'avatar-cyber-lime', label: 'Cyber Lime GT', color: '#a3e635' },
  { id: 'avatar-obsidian-cyan', label: 'Obsidian Cyan', color: '#38bdf8' },
  { id: 'avatar-crimson-blaze', label: 'Crimson Blaze', color: '#f43f5e' },
  { id: 'avatar-royal-amethyst', label: 'Royal Amethyst', color: '#a855f7' },
  { id: 'avatar-solar-gold', label: 'Solar Gold', color: '#fbbf24' },
]

export function SettingsPage() {
  const { profile, updateProfileState, logout } = useAuth()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'preferences' | 'data'>('profile')

  // Profile Form
  const [displayName, setDisplayName] = useState(profile?.displayName || '')
  const [bio, setBio] = useState(profile?.bio || '')
  const [avatar, setAvatar] = useState(profile?.avatar || 'avatar-cyber-lime')
  const [visibility, setVisibility] = useState(profile?.visibility || 'PUBLIC')
  const [profileSaved, setProfileSaved] = useState(false)

  // Security Form
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordMessage, setPasswordMessage] = useState<{ text: string; isError: boolean } | null>(null)
  const [sessions, setSessions] = useState<SessionInfo[]>([])
  const [authMethods, setAuthMethods] = useState<AuthMethodsResponse | null>(null)
  const [unlinkMessage, setUnlinkMessage] = useState<string | null>(null)

  // Preferences
  const [graphicsPreset, setGraphicsPreset] = useState('high')
  const [audioVolume, setAudioVolume] = useState(80)

  useEffect(() => {
    if (activeTab === 'security') {
      let mounted = true
      authApiClient
        .getSessions()
        .then((res) => {
          if (mounted) setSessions(res.sessions)
        })
        .catch(() => {})

      authApiClient
        .getAuthMethods()
        .then((res) => {
          if (mounted) setAuthMethods(res)
        })
        .catch(() => {})

      return () => {
        mounted = false
      }
    }
  }, [activeTab])

  const handleUnlinkGoogle = async () => {
    try {
      await authApiClient.unlinkGoogle()
      const methods = await authApiClient.getAuthMethods()
      setAuthMethods(methods)
      setUnlinkMessage('Google account unlinked successfully.')
      setTimeout(() => setUnlinkMessage(null), 3000)
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to unlink Google account.')
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileSaved(false)
    try {
      await updateProfileState({ displayName, bio, avatar, visibility })
      setProfileSaved(true)
      setTimeout(() => setProfileSaved(false), 3000)
    } catch (err: any) {
      alert(err.message || 'Failed to update profile.')
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordMessage(null)
    if (newPassword.length < 15) {
      setPasswordMessage({ text: 'New password must be at least 15 characters long.', isError: true })
      return
    }

    try {
      await authApiClient.changePassword(currentPassword, newPassword)
      setPasswordMessage({ text: 'Password changed successfully! Other sessions revoked.', isError: false })
      setCurrentPassword('')
      setNewPassword('')
      authApiClient.getSessions().then((res) => setSessions(res.sessions)).catch(() => {})
    } catch (err: any) {
      setPasswordMessage({ text: err.message || 'Failed to update password.', isError: true })
    }
  }

  const handleRevokeSession = async (sessionId: string) => {
    try {
      await authApiClient.revokeSession(sessionId)
      setSessions((prev) => prev.filter((s) => s.id !== sessionId))
    } catch (err: any) {
      alert(err.message || 'Failed to revoke session.')
    }
  }

  const handleExportData = async () => {
    try {
      const [writing, typing] = await Promise.all([
        authApiClient.getWritingSessions(100, 0),
        authApiClient.getTypingSessions(100, 0),
      ])

      const dataBlob = new Blob(
        [JSON.stringify({ profile, writing: writing.sessions, typing: typing.sessions }, null, 2)],
        { type: 'application/json' },
      )
      const url = URL.createObjectURL(dataBlob)
      const a = document.createElement('a')
      a.href = url
      a.download = `typo_export_${profile?.username || 'user'}_${Date.now()}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err: any) {
      alert('Failed to export data: ' + err.message)
    }
  }

  const handleDeleteAccount = async () => {
    const confirmed = prompt('Type DELETE to permanently erase your TYPO account and all records:')
    if (confirmed === 'DELETE') {
      try {
        await authApiClient.deleteAccount()
        await logout()
        navigate('/')
      } catch (err: any) {
        alert(err.message || 'Failed to delete account.')
      }
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-8 border-b border-subtle pb-6">
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Account Settings</h1>
        <p className="text-xs text-muted">Manage your profile, password security, preferences, and data privacy.</p>
      </div>

      {/* Tabs */}
      <div className="mb-8 flex gap-2 border-b border-subtle pb-3">
        {(['profile', 'security', 'preferences', 'data'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-xl px-4 py-2 font-display text-xs font-semibold uppercase tracking-wider transition-colors ${
              activeTab === tab
                ? 'bg-lime text-midnight'
                : 'text-muted hover:text-white hover:bg-surfaceElevated'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="flex flex-col gap-6 rounded-2xl border border-subtle bg-surface p-6 shadow-xl">
          <h2 className="font-display text-base font-bold text-white">Public Profile</h2>

          {profileSaved && (
            <div className="rounded-xl border border-lime/30 bg-lime/10 p-3 text-xs text-lime">
              Profile updated successfully!
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label className="font-mono text-xs text-muted">Avatar Theme</label>
            <div className="flex flex-wrap gap-3">
              {AVATAR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAvatar(opt.id)}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs transition-all ${
                    avatar === opt.id
                      ? 'border-lime bg-lime/10 text-white shadow-lg'
                      : 'border-subtle bg-midnight text-muted hover:text-white'
                  }`}
                >
                  <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: opt.color }} />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="font-mono text-xs text-muted">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="rounded-xl border border-subtle bg-midnight px-4 py-2 font-body text-sm text-white focus:border-lime focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-mono text-xs text-muted">Username (Read-only)</label>
              <input
                type="text"
                disabled
                value={profile?.username || ''}
                className="rounded-xl border border-subtle bg-midnight/50 px-4 py-2 font-body text-sm text-muted cursor-not-allowed"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-mono text-xs text-muted">Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell others about your writing craft or racing style..."
              className="rounded-xl border border-subtle bg-midnight px-4 py-2 font-body text-sm text-white focus:border-lime focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-mono text-xs text-muted">Profile Visibility</label>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as any)}
              className="rounded-xl border border-subtle bg-midnight px-4 py-2 font-body text-sm text-white focus:border-lime focus:outline-none"
            >
              <option value="PUBLIC">Public (Visible to all users in search)</option>
              <option value="FRIENDS_ONLY">Friends Only</option>
              <option value="PRIVATE">Private</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto self-start rounded-xl bg-lime px-6 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-midnight hover:scale-105 transition-transform"
          >
            Save Profile
          </button>
        </form>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className="flex flex-col gap-8">
          {/* Linked Authentication Methods */}
          <div className="flex flex-col gap-4 rounded-2xl border border-subtle bg-surface p-6 shadow-xl">
            <div className="flex flex-col gap-1">
              <h2 className="font-display text-base font-bold text-white">Linked Accounts & Authentication</h2>
              <p className="font-body text-xs text-muted">
                Manage your connected authentication providers and sign-in credentials.
              </p>
            </div>

            {unlinkMessage && (
              <div className="rounded-xl border border-lime/30 bg-lime/10 p-3 text-xs text-lime">
                {unlinkMessage}
              </div>
            )}

            <div className="flex flex-col gap-3">
              {/* Google OAuth Provider Row */}
              {(() => {
                const googleAccount = authMethods?.providers.find((p) => p.provider === 'google')
                return (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-subtle bg-midnight/40 p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-subtle bg-surfaceElevated">
                        <svg className="h-5 w-5" viewBox="0 0 24 24">
                          <path
                            fill="#4285F4"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                          />
                        </svg>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-display text-sm font-bold text-white">Google</span>
                        <span className="font-body text-xs text-muted">
                          {googleAccount ? `Connected (${googleAccount.email})` : 'Not connected'}
                        </span>
                      </div>
                    </div>

                    {googleAccount ? (
                      <button
                        type="button"
                        onClick={handleUnlinkGoogle}
                        disabled={!authMethods?.canUnlink}
                        title={
                          !authMethods?.canUnlink
                            ? 'Set a password before disconnecting your only login method'
                            : 'Disconnect Google account'
                        }
                        className="rounded-lg border border-rose-500/30 px-3.5 py-1.5 font-mono text-xs text-rose-400 hover:bg-rose-500/10 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Disconnect
                      </button>
                    ) : (
                      <GoogleSignInButton
                        mode="link"
                        label="Link Google Account"
                        className="!w-auto !py-2 !px-4 text-xs"
                      />
                    )}
                  </div>
                )
              })()}

              {/* Password Status Row */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-subtle bg-midnight/40 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-subtle bg-surfaceElevated font-mono text-lime">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-display text-sm font-bold text-white">Password Authentication</span>
                    <span className="font-body text-xs text-muted">
                      {authMethods?.hasPassword
                        ? 'Active (Argon2id passphrase set)'
                        : 'No password set (Google authentication only)'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleChangePassword} className="flex flex-col gap-4 rounded-2xl border border-subtle bg-surface p-6 shadow-xl">
            <h2 className="font-display text-base font-bold text-white">
              {authMethods?.hasPassword ? 'Change Password' : 'Set Account Password'}
            </h2>

            {passwordMessage && (
              <div
                className={`rounded-xl border p-3 text-xs ${
                  passwordMessage.isError
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-400'
                    : 'border-lime/30 bg-lime/10 text-lime'
                }`}
              >
                {passwordMessage.text}
              </div>
            )}

            {authMethods?.hasPassword && (
              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-xs text-muted">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="rounded-xl border border-subtle bg-midnight px-4 py-2 font-body text-sm text-white focus:border-lime focus:outline-none"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="font-mono text-xs text-muted">New Passphrase (15+ chars)</label>
                <span className={`font-mono text-[11px] ${newPassword.length >= 15 ? 'text-lime' : 'text-muted'}`}>
                  {newPassword.length} / 15 chars
                </span>
              </div>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="rounded-xl border border-subtle bg-midnight px-4 py-2 font-body text-sm text-white focus:border-lime focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto self-start rounded-xl bg-lime px-6 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-midnight hover:scale-105 transition-transform"
            >
              Update Password
            </button>
          </form>

          {/* Active Sessions */}
          <div className="rounded-2xl border border-subtle bg-surface p-6 shadow-xl">
            <h2 className="mb-4 font-display text-base font-bold text-white">Active Sessions</h2>
            <div className="flex flex-col gap-3">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-subtle bg-midnight/40 p-3.5 text-xs"
                >
                  <div className="flex flex-col">
                    <span className="font-mono text-white">
                      {s.isCurrent ? 'Current Browser Session' : 'Active Web Session'}
                    </span>
                    <span className="text-muted">Last active: {new Date(s.lastUsedAt).toLocaleString()}</span>
                  </div>

                  {!s.isCurrent && (
                    <button
                      type="button"
                      onClick={() => handleRevokeSession(s.id)}
                      className="rounded-lg border border-subtle px-3 py-1 text-xs text-rose-400 hover:bg-rose-500/10"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Preferences Tab */}
      {activeTab === 'preferences' && (
        <div className="flex flex-col gap-6 rounded-2xl border border-subtle bg-surface p-6 shadow-xl">
          <h2 className="font-display text-base font-bold text-white">Graphics & Sound Preferences</h2>

          <div className="flex flex-col gap-2">
            <label className="font-mono text-xs text-muted">3D Graphics Preset</label>
            <select
              value={graphicsPreset}
              onChange={(e) => setGraphicsPreset(e.target.value)}
              className="rounded-xl border border-subtle bg-midnight px-4 py-2 font-body text-sm text-white focus:border-lime focus:outline-none"
            >
              <option value="auto">Auto (Hardware Detection)</option>
              <option value="low">Low (Mobile / High Performance)</option>
              <option value="medium">Medium</option>
              <option value="high">High (Soft Shadows, Anti-aliasing)</option>
              <option value="ultra">Ultra (Full Reflections & Particles)</option>
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="font-mono text-xs text-muted">Audio SFX Volume</label>
              <span className="font-mono text-xs text-lime">{audioVolume}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={audioVolume}
              onChange={(e) => setAudioVolume(parseInt(e.target.value))}
              className="accent-lime"
            />
          </div>
        </div>
      )}

      {/* Data & Privacy Tab */}
      {activeTab === 'data' && (
        <div className="flex flex-col gap-8">
          <div className="rounded-2xl border border-subtle bg-surface p-6 shadow-xl">
            <h2 className="mb-2 font-display text-base font-bold text-white">Export Your Data</h2>
            <p className="mb-4 text-xs text-muted">
              Download a complete JSON export of all your writing sessions, evaluations, and typing race records.
            </p>
            <button
              type="button"
              onClick={handleExportData}
              className="rounded-xl border border-subtle bg-surfaceElevated px-5 py-2.5 font-display text-xs font-semibold uppercase tracking-wider text-white hover:bg-white/10"
            >
              Export JSON Archive
            </button>
          </div>

          <div className="rounded-2xl border border-rose-500/30 bg-surface p-6 shadow-xl">
            <h2 className="mb-2 font-display text-base font-bold text-rose-400">Danger Zone</h2>
            <p className="mb-4 text-xs text-muted">
              Permanently delete your account, credentials, writing history, and personal records. This action cannot be undone.
            </p>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="rounded-xl bg-rose-500/20 border border-rose-500/40 px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-rose-400 hover:bg-rose-500/30"
            >
              Delete Account
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
