import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'

export function HomePage() {
  return (
    <>
      {/* ── Hero Section ──────────────────────────────────────────── */}
      <section className="relative overflow-hidden flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-6 text-center">
        {/* Subtle decorative radial gradients */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center"
        >
          <div className="h-[32rem] w-[32rem] rounded-full bg-lime/5 blur-3xl" />
          <div className="absolute h-[48rem] w-[48rem] rounded-full bg-surface/80 -z-20" />
        </div>

        <div className="animate-fade-in max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-subtle bg-surface mb-6">
            <span className="h-1.5 w-1.5 rounded-full bg-lime animate-pulse" />
            <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-muted">
              Intelligent Studio &bull; Competitive Motorsport
            </span>
          </div>

          <p className="mb-4 font-serif text-lg italic text-muted sm:text-2xl">
            Write. Type. Compete.
          </p>

          <h1 className="font-display text-hero font-extrabold tracking-tighter text-white sm:text-[7rem] md:text-[9.5rem] leading-none">
            TY<span className="text-lime">PO</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            The dual-engine platform designed to master both the craft of original thought and the speed of mechanical execution. Free-form AI-evaluated essays meet real-time competitive 3D typing racing.
          </p>
        </div>

        <div className="mt-10 flex animate-slide-up flex-col gap-3 sm:flex-row sm:gap-4 w-full sm:w-auto">
          <Link to="/writing" className="w-full sm:w-auto">
            <Button variant="primary" size="lg" className="w-full sm:w-auto">
              Launch Writing Studio
            </Button>
          </Link>
          <Link to="/arena" className="w-full sm:w-auto">
            <Button variant="secondary" size="lg" className="w-full sm:w-auto">
              Enter Typing Arena
            </Button>
          </Link>
          <Link to="/multiplayer" className="w-full sm:w-auto">
            <Button variant="ghost" size="lg" className="w-full sm:w-auto text-muted hover:text-white">
              Multiplayer Paddock &rarr;
            </Button>
          </Link>
        </div>

        {/* Scroll hint */}
        <div className="mt-16 flex flex-col items-center gap-2 text-muted animate-fade-in">
          <span className="text-[10px] font-mono uppercase tracking-widest text-muted/80">Explore Capabilities</span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            className="animate-bounce text-muted"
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

      {/* ── How TYPO Works ────────────────────────────────────────── */}
      <section className="border-t border-subtle bg-surface/30 px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="font-display text-xs font-bold uppercase tracking-widest text-lime">
              Architecture & Workflow
            </span>
            <h2 className="mt-2 text-3xl font-display font-extrabold text-white sm:text-4xl">
              Two Disciplines. Zero Compromises.
            </h2>
            <p className="mt-3 text-sm text-muted leading-relaxed">
              Writing composition and mechanical typing are fundamentally independent skills. TYPO isolates them completely so you never compromise creative argument for raw typing speed.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-2xl border border-subtle bg-surface space-y-3">
              <div className="w-10 h-10 rounded-xl bg-lime/10 border border-lime/30 flex items-center justify-center font-mono font-bold text-lime text-sm">
                01
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                Select Your Discipline
              </h3>
              <p className="text-xs text-muted leading-relaxed">
                Choose between structured essay formulation across 11 topic categories, or competitive speed trials over 105 verified literary passages.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-subtle bg-surface space-y-3">
              <div className="w-10 h-10 rounded-xl bg-lime/10 border border-lime/30 flex items-center justify-center font-mono font-bold text-lime text-sm">
                02
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                Authentic Manual Execution
              </h3>
              <p className="text-xs text-muted leading-relaxed">
                Compose with anti-paste integrity barriers in Writing Arena, or race against real-time opponents with monotonic sequence validation and strict error barriers.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-subtle bg-surface space-y-3">
              <div className="w-10 h-10 rounded-xl bg-lime/10 border border-lime/30 flex items-center justify-center font-mono font-bold text-lime text-sm">
                03
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                Deep Feedback & Progression
              </h3>
              <p className="text-xs text-muted leading-relaxed">
                Receive grounded 8-dimension rubric analysis with radar chart diagnostics, earn fair credit rewards, customize your GT racer, and climb ranked Elo divisions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Feature Showcase ──────────────────────────────────────── */}
      <section className="border-t border-subtle">
        <div className="mx-auto grid max-w-6xl gap-0 md:grid-cols-2">
          {/* Writing Studio */}
          <div className="border-b border-subtle px-8 py-16 md:border-b-0 md:border-r md:px-12 md:py-20">
            <span className="font-display text-xs font-semibold uppercase tracking-widest text-lime">
              Intelligent Writing
            </span>
            <h2 className="mt-3 font-display text-heading font-bold tracking-tight text-white">
              Writing Studio
            </h2>
            <p className="mt-4 leading-relaxed text-muted text-sm">
              Formulate compelling arguments across 106 curated topics. Features monotonic session timing, autosave draft recovery, and explainable client-side NLP evaluation across readability, lexical diversity, and coherence.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                to="/writing"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime transition-colors hover:text-white"
              >
                Open Studio &rarr;
              </Link>
              <Link
                to="/writing/arena"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-lime"
              >
                AI Writing Arena
                <span className="rounded bg-lime/10 border border-lime/30 px-1.5 py-0.5 font-mono text-[9px] font-bold text-lime">TIMED</span>
              </Link>
            </div>
          </div>

          {/* AI Writing Arena */}
          <div className="border-b border-subtle px-8 py-16 md:border-b-0 md:px-12 md:py-20">
            <span className="font-display text-xs font-semibold uppercase tracking-widest text-lime">
              Deadline Sprint
            </span>
            <h2 className="mt-3 font-display text-heading font-bold tracking-tight text-white">
              AI Writing Arena
            </h2>
            <p className="mt-4 leading-relaxed text-muted text-sm">
              Formulate original essays under strict deadline pressure. Includes strict anti-paste manual typing enforcement, composition cadence telemetry, and an 8-dimension rubric evaluated by Google Gemini.
            </p>
            <div className="mt-6">
              <Link
                to="/writing/arena"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime transition-colors hover:text-white"
              >
                Enter AI Arena &rarr;
              </Link>
            </div>
          </div>

          {/* Typing Arena */}
          <div className="border-b border-subtle px-8 py-16 md:border-b-0 md:border-r md:px-12 md:py-20">
            <span className="font-display text-xs font-semibold uppercase tracking-widest text-lime">
              Solo Motorsport
            </span>
            <h2 className="mt-3 font-display text-heading font-bold tracking-tight text-white">
              Typing Arena
            </h2>
            <p className="mt-4 leading-relaxed text-muted text-sm">
              Challenge yourself across 105 curated literary passages. Experience real-time Gross and Correct WPM calculation, consistency metrics, error heatmaps, and 5 bot difficulty tiers (Rookie to Expert).
            </p>
            <div className="mt-6">
              <Link
                to="/arena"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime transition-colors hover:text-white"
              >
                Start Solo Trial &rarr;
              </Link>
            </div>
          </div>

          {/* Real-Time Multiplayer */}
          <div className="border-b border-subtle px-8 py-16 md:border-b-0 md:px-12 md:py-20">
            <span className="font-display text-xs font-semibold uppercase tracking-widest text-lime">
              Real-Time Grand Prix
            </span>
            <h2 className="mt-3 font-display text-heading font-bold tracking-tight text-white">
              Multiplayer Racing Paddock
            </h2>
            <p className="mt-4 leading-relaxed text-muted text-sm">
              Race head-to-head on the 5-lane Midnight Grand Prix circuit. Features authoritative room management with host departure room closure, 10 Hz snapshot broadcasts, 30s disconnect grace period, and ranked matchmaking.
            </p>
            <div className="mt-6">
              <Link
                to="/multiplayer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime transition-colors hover:text-white"
              >
                Join Racing Paddock &rarr;
              </Link>
            </div>
          </div>

          {/* Garage & 3D Customization */}
          <div className="border-b border-subtle px-8 py-16 md:border-b-0 md:border-r md:px-12 md:py-20">
            <span className="font-display text-xs font-semibold uppercase tracking-widest text-lime">
              Automotive Showroom
            </span>
            <h2 className="mt-3 font-display text-heading font-bold tracking-tight text-white">
              Vehicle Customization Garage
            </h2>
            <p className="mt-4 leading-relaxed text-muted text-sm">
              Inspect 6 aerodynamic vehicle classes from the starter STRIKE coupe to the Le Mans APEX flagship. Customize clearcoat paint, rim finishes, liveries, and exhaust effects with zero typing advantage.
            </p>
            <div className="mt-6">
              <Link
                to="/garage"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime transition-colors hover:text-white"
              >
                Inspect Vehicles &rarr;
              </Link>
            </div>
          </div>

          {/* Performance Lab */}
          <div className="px-8 py-16 md:px-12 md:py-20">
            <span className="font-display text-xs font-semibold uppercase tracking-widest text-lime">
              Deep Analytics
            </span>
            <h2 className="mt-3 font-display text-heading font-bold tracking-tight text-white">
              Performance Lab
            </h2>
            <p className="mt-4 leading-relaxed text-muted text-sm">
              7 diagnostic analytics tabs tracking your typing cadence, keystroke rhythm timeline, QWERTY error weakness heatmap, Elo competitive rating trajectory, and evidence-based practice recommendations.
            </p>
            <div className="mt-6">
              <Link
                to="/analytics"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime transition-colors hover:text-white"
              >
                Explore Performance Lab &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Principles Strip ─────────────────────────────────────── */}
      <section className="border-t border-subtle px-6 py-16 bg-surface/20">
        <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-3">
          {[
            {
              title: 'Explainable AI Feedback',
              desc: 'Grounded rubric evaluation that highlights strengths, corrections, and actionable improvements without generic default scores.',
            },
            {
              title: 'Absolute Competitive Fairness',
              desc: 'Visual upgrades and liveries are strictly cosmetic. Racing velocity is earned purely through verified, accurate typing.',
            },
            {
              title: 'Editorial Craft & Focus',
              desc: 'Engineered for uninterrupted concentration — clean typography, zero visual noise, and distraction-free dark interfaces.',
            },
          ].map((item) => (
            <div key={item.title} className="p-4 rounded-xl border border-subtle bg-surface/50">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-lime">
                {item.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
