import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'

export function HomePage() {
  return (
    <>
      {/* ── Hero ──────────────────────────────────────────────────── */}
      <section className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-6 text-center">
        <div className="animate-fade-in">
          <p className="mb-4 font-serif text-lg italic text-muted sm:text-xl">
            Write. Type. Compete.
          </p>

          <h1 className="font-display text-hero font-extrabold tracking-tighter text-white sm:text-[7rem] md:text-[9rem]">
            TY<span className="text-lime">PO</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            AI-powered writing and competitive typing platform — built for those
            who want to master both the craft and speed of thought.
          </p>
        </div>

        <div className="mt-10 flex animate-slide-up flex-col gap-3 sm:flex-row sm:gap-4">
          <Link to="/writing">
            <Button variant="primary" size="lg">
              Open Writing Studio
            </Button>
          </Link>
          <Link to="/arena">
            <Button variant="secondary" size="lg">
              Enter Typing Arena
            </Button>
          </Link>
        </div>

        {/* Scroll hint */}
        <div className="mt-20 flex flex-col items-center gap-2 text-muted animate-fade-in">
          <span className="text-xs uppercase tracking-widest">Explore</span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            className="animate-bounce"
          >
            <path
              d="M8 3v10m0 0l-3.5-3.5M8 13l3.5-3.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </section>

      {/* ── Features ──────────────────────────────────────────────── */}
      <section className="border-t border-subtle">
        <div className="mx-auto grid max-w-6xl gap-0 md:grid-cols-2">
          {/* Writing Studio */}
          <div className="border-b border-subtle px-8 py-16 md:border-b-0 md:border-r md:px-12 md:py-20">
            <span className="font-display text-xs font-semibold uppercase tracking-widest text-lime">
              Writing Studio
            </span>
            <h2 className="mt-3 font-display text-heading font-bold tracking-tight text-white">
              Intelligent Writing Studio
            </h2>
            <p className="mt-4 leading-relaxed text-muted">
              Generate structured prompts across 11 diverse academic and creative categories. Compose in a distraction-free studio with automated autosave, real-time cadence tracking, and comprehensive rubric evaluation.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                to="/writing"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-lime transition-colors hover:text-white"
              >
                Start Writing
                <span aria-hidden="true">&rarr;</span>
              </Link>
              <Link
                to="/writing/arena"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-lime"
              >
                AI Writing Arena
                <span className="rounded bg-lime/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-lime">TIMED</span>
              </Link>
            </div>
          </div>

          {/* Typing Arena */}
          <div className="border-b border-subtle px-8 py-16 md:border-b-0 md:px-12 md:py-20">
            <span className="font-display text-xs font-semibold uppercase tracking-widest text-lime">
              Competitive Typing
            </span>
            <h2 className="mt-3 font-display text-heading font-bold tracking-tight text-white">
              Competitive Typing Arena
            </h2>
            <p className="mt-4 leading-relaxed text-muted">
              Master speed and accuracy across 105 curated literary passages. Experience real-time WPM calculation, keystroke rhythm analysis, and intelligent bot competition tuned to multiple skill tiers.
            </p>
            <div className="mt-6">
              <Link
                to="/arena"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-lime transition-colors hover:text-white"
              >
                Enter Typing Arena
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>

          {/* Real-Time Multiplayer */}
          <div className="border-b border-subtle px-8 py-16 md:border-b-0 md:border-r md:px-12 md:py-20">
            <span className="font-display text-xs font-semibold uppercase tracking-widest text-lime">
              Real-Time Grand Prix
            </span>
            <h2 className="mt-3 font-display text-heading font-bold tracking-tight text-white">
              Multiplayer Racing Arena
            </h2>
            <p className="mt-4 leading-relaxed text-muted">
              Race head-to-head on the 5-lane Midnight Grand Prix circuit. Features authoritative server synchronization, real-time position prediction, private room lobbies, and competitive Elo matchmaking.
            </p>
            <div className="mt-6">
              <Link
                to="/multiplayer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-lime transition-colors hover:text-white"
              >
                Join Racing Paddock
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>

          {/* Garage & 3D Customization */}
          <div className="px-8 py-16 md:px-12 md:py-20">
            <span className="font-display text-xs font-semibold uppercase tracking-widest text-lime">
              3D Automotive Showroom
            </span>
            <h2 className="mt-3 font-display text-heading font-bold tracking-tight text-white">
              Vehicle Customization Garage
            </h2>
            <p className="mt-4 leading-relaxed text-muted">
              Inspect 6 aerodynamic vehicle classes from the starter STRIKE coupe to the Le Mans APEX flagship. Personalize clearcoat paints, dynamic spoke rims, liveries, and neon underglow with zero competitive typing advantage.
            </p>
            <div className="mt-6">
              <Link
                to="/garage"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-lime transition-colors hover:text-white"
              >
                Explore Showroom
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Principles strip ─────────────────────────────────────── */}
      <section className="border-t border-subtle px-6 py-16">
        <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-3">
          {[
            {
              title: 'Intelligent Feedback',
              desc: 'AI-driven evaluation that explains why, not just what.',
            },
            {
              title: 'Fair Competition',
              desc: 'Visual flair is cosmetic. Progress is earned by accurate typing.',
            },
            {
              title: 'Editorial Craft',
              desc: 'Designed for focus — no clutter, no noise, just your words.',
            },
          ].map((item) => (
            <div key={item.title}>
              <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
