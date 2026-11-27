import { Link } from 'react-router-dom'

export function TypingArenaPage() {
  return (
    <section className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-6 text-center">
      <span className="font-display text-xs font-medium uppercase tracking-widest text-muted">
        Coming in Phase 3
      </span>
      <h1 className="mt-4 font-display text-display font-bold tracking-tight text-white">
        Typing Arena
      </h1>
      <p className="mt-4 max-w-md leading-relaxed text-muted">
        Real-time multiplayer typing races with 3D cars, accuracy tracking, and
        competitive leaderboards — passage-based, speed-validated.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-lime transition-colors hover:text-white"
      >
        <span aria-hidden="true">&larr;</span>
        Back to home
      </Link>
    </section>
  )
}
