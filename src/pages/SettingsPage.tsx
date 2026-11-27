import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/hooks/useAuth'
import { authApiClient } from '../features/auth/services/authApiClient'
import type { SessionInfo } from '../features/auth/types/auth.types'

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
      return () => {
        mounted = false
      }
    }
  }, [activeTab])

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
      a.download = `wordpace_export_${profile?.username || 'user'}_${Date.now()}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err: any) {
      alert('Failed to export data: ' + err.message)
    }
  }

  const handleDeleteAccount = async () => {
    const confirmed = prompt('Type DELETE to permanently erase your Wordpace account and all records:')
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
          <form onSubmit={handleChangePassword} className="flex flex-col gap-4 rounded-2xl border border-subtle bg-surface p-6 shadow-xl">
            <h2 className="font-display text-base font-bold text-white">Change Password</h2>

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
