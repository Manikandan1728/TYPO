import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../features/auth/hooks/useAuth'

export function Header() {
  const { pathname } = useLocation()
  const { user, profile, isAuthenticated, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userDropdownOpen, setUserDropdownOpen] = useState(false)

  const navItems = [
    { label: 'Writing Studio', path: '/writing' },
    { label: 'Writing Arena', path: '/writing/arena' },
    { label: 'Typing Arena', path: '/arena' },
    { label: 'Multiplayer', path: '/multiplayer' },
    { label: 'Garage', path: '/garage' },
    ...(isAuthenticated
      ? [
          { label: 'Leaderboards', path: '/leaderboards' },
          { label: 'Performance Lab', path: '/analytics' },
        ]
      : []),
  ]

  return (
    <header className="sticky top-0 z-50 border-b border-subtle bg-midnight/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        {/* Logo */}
        <Link
          to="/"
          className="font-display text-xl font-extrabold tracking-wider text-white transition-colors hover:text-lime"
        >
          TYPO
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-8 md:flex">
          {navItems.map(({ label, path }) => (
            <Link
              key={path}
              to={path}
              className={`text-sm font-medium transition-colors ${
                pathname === path
                  ? 'text-lime'
                  : 'text-muted hover:text-white'
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* Auth / Profile Area */}
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserDropdownOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-xl border border-subtle bg-surface px-3 py-1.5 transition-colors hover:border-lime/40"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-lime font-display text-xs font-bold uppercase text-midnight">
                  {profile?.displayName?.charAt(0) || user?.email?.charAt(0) || 'U'}
                </div>
                <span className="font-display text-xs font-semibold text-white">
                  {profile?.displayName || 'Driver'}
                </span>
                <svg className="h-3.5 w-3.5 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-subtle bg-surface p-2 shadow-2xl backdrop-blur-md">
                  <Link
                    to="/dashboard"
                    onClick={() => setUserDropdownOpen(false)}
                    className="block rounded-lg px-3 py-2 text-xs font-medium text-white hover:bg-surfaceElevated"
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/analytics"
                    onClick={() => setUserDropdownOpen(false)}
                    className="block rounded-lg px-3 py-2 text-xs font-medium text-lime hover:bg-surfaceElevated"
                  >
                    Performance Lab
                  </Link>
                  <Link
                    to="/leaderboards"
                    onClick={() => setUserDropdownOpen(false)}
                    className="block rounded-lg px-3 py-2 text-xs font-medium text-white hover:bg-surfaceElevated"
                  >
                    Leaderboards
                  </Link>
                  <Link
                    to="/friends"
                    onClick={() => setUserDropdownOpen(false)}
                    className="block rounded-lg px-3 py-2 text-xs font-medium text-white hover:bg-surfaceElevated"
                  >
                    Friends & Players
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setUserDropdownOpen(false)}
                    className="block rounded-lg px-3 py-2 text-xs font-medium text-white hover:bg-surfaceElevated"
                  >
                    Account Settings
                  </Link>
                  <div className="my-1 border-t border-subtle" />
                  <button
                    type="button"
                    onClick={() => {
                      setUserDropdownOpen(false)
                      logout()
                    }}
                    className="w-full text-left rounded-lg px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl border border-subtle bg-surface px-3.5 py-1.5 font-display text-xs font-semibold text-white hover:bg-white/5 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-lime px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-midnight transition-transform hover:scale-105"
              >
                Join Free
              </Link>
            </div>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="flex flex-col gap-1 md:hidden"
          aria-label="Toggle navigation"
        >
          <span
            className={`block h-0.5 w-5 bg-white transition-transform ${
              mobileOpen ? 'translate-y-1.5 rotate-45' : ''
            }`}
          />
          <span
            className={`block h-0.5 w-5 bg-white transition-opacity ${
              mobileOpen ? 'opacity-0' : ''
            }`}
          />
          <span
            className={`block h-0.5 w-5 bg-white transition-transform ${
              mobileOpen ? '-translate-y-1.5 -rotate-45' : ''
            }`}
          />
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <nav className="border-t border-subtle bg-midnight px-6 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {navItems.map(({ label, path }) => (
              <Link
                key={path}
                to={path}
                onClick={() => setMobileOpen(false)}
                className={`text-sm font-medium transition-colors ${
                  pathname === path
                    ? 'text-lime'
                    : 'text-muted hover:text-white'
                }`}
              >
                {label}
              </Link>
            ))}

            <div className="my-2 border-t border-subtle" />

            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-white"
                >
                  Dashboard
                </Link>
                <Link
                  to="/friends"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-white"
                >
                  Friends
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-white"
                >
                  Settings
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    logout()
                  }}
                  className="text-left text-sm font-medium text-rose-400"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-2 pt-1">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-subtle py-2 text-center text-xs font-semibold text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-lime py-2 text-center text-xs font-bold uppercase tracking-wider text-midnight"
                >
                  Join Free
                </Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  )
}
