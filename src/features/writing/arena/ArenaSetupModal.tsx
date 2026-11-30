import { useState } from 'react'
import type { ArenaCategory, ArenaDifficulty, ArenaConfig } from './types'

interface ArenaSetupModalProps {
  initialConfig?: Partial<ArenaConfig>
  isOpen: boolean
  isLoading?: boolean
  onConfirm: (config: ArenaConfig) => void
  onCancel?: () => void
}

const CATEGORIES: Array<{ id: ArenaCategory; label: string; icon: string; desc: string }> = [
  { id: 'technology', label: 'Technology', icon: '💻', desc: 'AI, computing ethics, and digital futures' },
  { id: 'science', label: 'Science', icon: '🔬', desc: 'Scientific inquiry, physics, and biotechnology' },
  { id: 'education', label: 'Education', icon: '🎓', desc: 'Learning paradigms, university futures, and skills' },
  { id: 'business', label: 'Business & Econ', icon: '📈', desc: 'Fintech, markets, monetary policy, and leadership' },
  { id: 'society', label: 'Society & Ethics', icon: '🏛️', desc: 'Civic discourse, algorithms, and social culture' },
  { id: 'environment', label: 'Environment', icon: '🌍', desc: 'Climate engineering, ecological policy, and renewables' },
  { id: 'ielts', label: 'IELTS Academic', icon: '📝', desc: 'Academic Task 2 prompt simulations' },
  { id: 'toefl', label: 'TOEFL iBT', icon: '📚', desc: 'Independent writing argumentation prompts' },
  { id: 'gre', label: 'GRE Issue', icon: '⚖️', desc: 'Analytical writing & dialectical reasoning' },
  { id: 'general', label: 'General Knowledge', icon: '💡', desc: 'Thought experiments and philosophical reasoning' },
  { id: 'narrative', label: 'Narrative Craft', icon: '🖋️', desc: 'Descriptive vignettes and creative expression' },
]

export function ArenaSetupModal({
  initialConfig,
  isOpen,
  isLoading = false,
  onConfirm,
}: ArenaSetupModalProps) {
  const [category, setCategory] = useState<ArenaCategory>(initialConfig?.category || 'technology')
  const [difficulty, setDifficulty] = useState<ArenaDifficulty>(initialConfig?.difficulty || 'intermediate')
  const [targetWords, setTargetWords] = useState<number>(initialConfig?.targetWords || 300)
  const [durationMinutes, setDurationMinutes] = useState<number>(initialConfig?.durationMinutes || 15)

  if (!isOpen) return null

  const targetWpm = Math.round((targetWords / Math.max(1, durationMinutes)) * 10) / 10
  const isHighSpeed = targetWpm >= 45

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onConfirm({
      category,
      difficulty,
      targetWords,
      durationMinutes,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/80 p-4 backdrop-blur-md">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-subtle bg-surface p-6 sm:p-8 shadow-2xl">
        <div className="mb-6 flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-lime" />
            <span className="font-mono text-xs uppercase tracking-widest text-lime">AI Writing Arena</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Configure Your Writing Sprint
          </h1>
          <p className="font-body text-xs text-muted">
            Original composition under time pressure. Real-time typing metrics and live Gemini 8-dimension evaluation.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {/* Category Selection */}
          <div className="flex flex-col gap-2">
            <label className="font-mono text-xs text-muted">Discipline & Category</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all ${
                    category === cat.id
                      ? 'border-lime bg-lime/10 text-white shadow-sm'
                      : 'border-subtle bg-surfaceElevated text-muted hover:border-subtle/80 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-display text-xs font-bold">
                    <span>{cat.icon}</span>
                    <span className={category === cat.id ? 'text-lime' : 'text-white'}>{cat.label}</span>
                  </div>
                  <span className="line-clamp-1 text-[10px] text-muted/70">{cat.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty Selection */}
          <div className="flex flex-col gap-2">
            <label className="font-mono text-xs text-muted">Difficulty Tier</label>
            <div className="grid grid-cols-3 gap-2">
              {(['beginner', 'intermediate', 'advanced'] as ArenaDifficulty[]).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  className={`rounded-xl border py-2.5 font-display text-xs font-bold uppercase tracking-wider transition-all ${
                    difficulty === diff
                      ? 'border-lime bg-lime/10 text-lime'
                      : 'border-subtle bg-surfaceElevated text-muted hover:text-white'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          {/* Target Words and Duration Sliders */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Target Words */}
            <div className="flex flex-col gap-2 rounded-2xl border border-subtle bg-surfaceElevated p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-muted">Target Word Count</span>
                <span className="font-mono text-sm font-bold text-lime">{targetWords} words</span>
              </div>
              <input
                type="range"
                min={100}
                max={1000}
                step={25}
                value={targetWords}
                onChange={(e) => setTargetWords(Number(e.target.value))}
                className="accent-lime"
              />
              <div className="flex justify-between font-mono text-[10px] text-muted/60">
                <span>100 w (Micro)</span>
                <span>500 w (Essay)</span>
                <span>1000 w (Extended)</span>
              </div>
            </div>

            {/* Duration Minutes */}
            <div className="flex flex-col gap-2 rounded-2xl border border-subtle bg-surfaceElevated p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-muted">Sprint Duration</span>
                <span className="font-mono text-sm font-bold text-lime">{durationMinutes} min</span>
              </div>
              <input
                type="range"
                min={1}
                max={60}
                step={1}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="accent-lime"
              />
              <div className="flex justify-between font-mono text-[10px] text-muted/60">
                <span>1 min</span>
                <span>15 min</span>
                <span>60 min</span>
              </div>
            </div>
          </div>

          {/* Target Composition Speed Telemetry Card */}
          <div className="flex flex-col gap-2 rounded-2xl border border-subtle bg-midnight p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-muted">Required Composition Cadence</span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-lg font-bold text-white">{targetWpm}</span>
                <span className="font-mono text-xs text-lime">WPM</span>
              </div>
            </div>

            {isHighSpeed ? (
              <div className="flex items-center gap-2 text-amber-400 text-xs">
                <span>⚡</span>
                <span>
                  High target speed: composing original arguments at &gt;45 WPM requires intense focus, distinct from transcription typing speed.
                </span>
              </div>
            ) : (
              <p className="text-xs text-muted/80">
                Balanced pacing: allows ~{Math.round(60 / (targetWpm || 1))} seconds per word for deliberation and revision.
              </p>
            )}
          </div>

          {/* Writing Integrity Notice */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-lime/30 bg-lime/5 p-3.5 text-xs">
            <span className="font-mono text-lime font-bold">🔒</span>
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-lime">
                Manual Typing Integrity
              </span>
              <p className="text-[11px] text-zinc-300 leading-relaxed">
                Manual typing only. Clipboard and external text insertion are disabled to ensure authentic writing and typing practice.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-xl bg-lime py-3.5 font-display text-xs font-bold uppercase tracking-wider text-midnight transition-transform hover:scale-[1.01] disabled:opacity-50"
          >
            {isLoading ? 'Generating Topic with Gemini...' : 'Generate AI Topic & Start'}
          </button>
        </form>
      </div>
    </div>
  )
}
