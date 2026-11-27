interface AnnotatedEssayViewProps {
  content: string
  corrections: Array<{
    originalExcerpt: string
    suggestedCorrection: string
    explanation: string
    category: 'grammar' | 'style' | 'mechanics' | 'vocabulary'
    severity: 'error' | 'suggestion'
  }>
  activeFilter: 'all' | 'grammar' | 'style' | 'mechanics' | 'vocabulary'
}

export function AnnotatedEssayView({
  content,
  corrections,
  activeFilter,
}: AnnotatedEssayViewProps) {
  const filteredCorrections = corrections.filter(
    (c) => activeFilter === 'all' || c.category === activeFilter,
  )

  // Break text into segments based on verified exact excerpt matches
  const segments: Array<{ text: string; correction?: typeof corrections[0] }> = []
  let remainingText = content

  for (const corr of filteredCorrections) {
    if (!corr.originalExcerpt) continue
    const idx = remainingText.indexOf(corr.originalExcerpt)
    if (idx !== -1) {
      if (idx > 0) {
        segments.push({ text: remainingText.slice(0, idx) })
      }
      segments.push({ text: corr.originalExcerpt, correction: corr })
      remainingText = remainingText.slice(idx + corr.originalExcerpt.length)
    }
  }
  if (remainingText.length > 0) {
    segments.push({ text: remainingText })
  }

  return (
    <div className="rounded-lg border border-subtle bg-surface p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle pb-3">
        <h4 className="font-display text-sm font-semibold text-white">
          Annotated Original Essay
        </h4>
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="text-muted">Annotations:</span>
          <span className="rounded bg-rose-500/10 px-2 py-0.5 text-rose-400 border border-rose-500/20">
            Error
          </span>
          <span className="rounded bg-amber-500/10 px-2 py-0.5 text-amber-400 border border-amber-500/20">
            Suggestion
          </span>
        </div>
      </div>

      <div className="whitespace-pre-wrap font-body text-sm leading-relaxed text-white/90">
        {segments.map((seg, i) => {
          if (!seg.correction) {
            return <span key={i}>{seg.text}</span>
          }
          const isError = seg.correction.severity === 'error'
          return (
            <mark
              key={i}
              className={`rounded px-1 py-0.5 transition-colors cursor-help ${
                isError
                  ? 'bg-rose-500/20 text-rose-200 border-b-2 border-rose-500'
                  : 'bg-amber-500/20 text-amber-200 border-b-2 border-amber-400'
              }`}
              title={`${seg.correction.explanation} → Suggested: "${seg.correction.suggestedCorrection}"`}
            >
              {seg.text}
            </mark>
          )
        })}
      </div>
    </div>
  )
}
