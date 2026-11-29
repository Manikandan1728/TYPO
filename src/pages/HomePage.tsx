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
          <div className="border-b border-subtle px-8 py-16 md:border-b-0 md:border-r md:px-12 md:py-22">
            <span className="font-display text-xs font-medium uppercase tracking-widest text-muted">
              01
            </span>
            <h2 className="mt-3 font-display text-heading font-bold tracking-tight text-white">
              Writing Studio
            </h2>
            <p className="mt-4 max-w-sm leading-relaxed text-muted">
              Generate topics across argumentative, analytical, and
              exam-oriented modes. Compose freely, then receive actionable AI
              feedback on grammar, coherence, vocabulary, and argument quality.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                to="/writing"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-lime transition-colors hover:text-white"
              >
                Start writing
                <span aria-hidden="true">&rarr;</span>
              </Link>
              <Link
                to="/writing/arena"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-lime"
              >
                AI Writing Arena
                <span className="rounded bg-lime/20 px-1.5 py-0.2 font-mono text-[9px] font-bold text-lime">NEW</span>
              </Link>
            </div>
          </div>

          {/* Typing Arena */}
          <div className="px-8 py-16 md:px-12 md:py-22">
            <span className="font-display text-xs font-medium uppercase tracking-widest text-muted">
              02
            </span>
            <h2 className="mt-3 font-display text-heading font-bold tracking-tight text-white">
              Typing Arena
            </h2>
            <p className="mt-4 max-w-sm leading-relaxed text-muted">
              Race against friends in real-time with 3D cars driven by your
              typing speed. Measure WPM, accuracy, and consistency across
              curated passages in private or public rooms.
            </p>
            <Link
              to="/arena"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-lime transition-colors hover:text-white"
            >
              Enter arena
              <span aria-hidden="true">&rarr;</span>
            </Link>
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
