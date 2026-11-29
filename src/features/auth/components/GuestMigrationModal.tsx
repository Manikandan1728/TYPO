import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { authApiClient } from '../services/authApiClient'
import { LocalWritingRepository } from '../../writing/services/writingRepository'
import { LocalTypingRepository } from '../../typing/services/typingRepository'

const writingRepo = new LocalWritingRepository()
const typingRepo = new LocalTypingRepository()

const TYPO_MIGRATION_DISMISSED_KEY = 'typo_migration_dismissed'
const LEGACY_MIGRATION_DISMISSED_KEY = 'wordpace_migration_dismissed'

export function GuestMigrationModal() {
  const { isAuthenticated } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [isMigrating, setIsMigrating] = useState(false)
  const [migratedStats, setMigratedStats] = useState<{ writing: number; typing: number } | null>(null)
  const [guestWritingCount, setGuestWritingCount] = useState(0)
  const [guestTypingCount, setGuestTypingCount] = useState(0)

  useEffect(() => {
    if (!isAuthenticated) return

    const dismissed = localStorage.getItem(TYPO_MIGRATION_DISMISSED_KEY) || localStorage.getItem(LEGACY_MIGRATION_DISMISSED_KEY)
    if (dismissed === 'true') return

    let active = true
    // Inspect local storage for guest sessions
    writingRepo.getCompletedSessions().then((writingSessions) => {
      const typingSessions = typingRepo.getSessions()
      if (active && (writingSessions.length > 0 || typingSessions.length > 0)) {
        setGuestWritingCount(writingSessions.length)
        setGuestTypingCount(typingSessions.length)
        setIsOpen(true)
      }
    })

    return () => {
      active = false
    }
  }, [isAuthenticated])

  if (!isOpen || !isAuthenticated) return null

  const handleDismiss = () => {
    localStorage.setItem(TYPO_MIGRATION_DISMISSED_KEY, 'true')
    localStorage.setItem(LEGACY_MIGRATION_DISMISSED_KEY, 'true')
    setIsOpen(false)
  }

  const handleMigrate = async () => {
    setIsMigrating(true)
    try {
      const writingSessions = await writingRepo.getCompletedSessions()
      const typingSessions = typingRepo.getSessions()

      const clientImportId = `import_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`

      const payload = {
        clientImportId,
        writingSessions: writingSessions.map((w) => ({
          id: w.id,
          topic: w.topic.title,
          category: w.topic.category,
          difficulty: w.topic.difficulty,
          essayText: w.content,
          duration: w.config.durationSeconds,
          metrics: {
            wordCount: w.metrics.wordCount,
          },
          evaluation: w.evaluation
            ? {
                provider: w.evaluation.providerType,
                model: w.evaluation.modelIdentifier || 'nlp',
                rubricVersion: w.evaluation.rubricVersion || 'wordpace-7c-v1',
                evaluationType: w.evaluation.mode,
                overallScore: w.evaluation.overallScoreOutOfTen * 10,
                criteria: { list: w.evaluation.criteria },
              }
            : undefined,
          completedAt: new Date(w.submittedAt).toISOString(),
        })),
        typingSessions: typingSessions.map((t) => ({
          id: t.id,
          mode: t.config.mode,
          passageId: t.passage.id,
          duration: t.metrics.elapsedSeconds,
          grossWpm: t.metrics.grossWpm,
          correctWpm: t.metrics.correctWpm,
          netWpm: t.metrics.netWpm,
          accuracy: t.metrics.accuracyPercentage,
          consistency: t.metrics.consistencyPercentage,
          raceResult: t.raceDetails
            ? {
                difficulty: t.config.difficulty || 'amateur',
                finishPosition: t.raceDetails.position,
                completionTime: t.metrics.elapsedSeconds,
              }
            : undefined,
          completedAt: new Date(t.date).toISOString(),
        })),
      }

      const res = await authApiClient.migrateGuestData(payload)
      setMigratedStats({
        writing: res.importedWritingCount,
        typing: res.importedTypingCount,
      })

      localStorage.setItem(TYPO_MIGRATION_DISMISSED_KEY, 'true')
      localStorage.setItem(LEGACY_MIGRATION_DISMISSED_KEY, 'true')
    } catch (err) {
      console.error('Migration error:', err)
    } finally {
      setIsMigrating(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/80 p-4 backdrop-blur-md">
      <div className="w-full max-w-md rounded-2xl border border-subtle bg-surface p-6 shadow-2xl">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime/10 text-lime">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
              />
            </svg>
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-white">Migrate Guest History</h3>
            <p className="text-xs text-muted">Sync your device data to your new cloud account</p>
          </div>
        </div>

        {migratedStats ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-lime/30 bg-lime/10 p-4 text-xs text-lime">
              ✓ Successfully synced {migratedStats.writing} writing sessions and {migratedStats.typing} typing
              records to your cloud profile!
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-full rounded-xl bg-lime py-2.5 font-display text-xs font-bold uppercase tracking-wider text-midnight transition-transform hover:scale-[1.02]"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-xs leading-relaxed text-muted">
              We found <span className="font-semibold text-white">{guestWritingCount} essay(s)</span> and{' '}
              <span className="font-semibold text-white">{guestTypingCount} typing race(s)</span> saved on this
              browser. Would you like to merge them with your authenticated profile?
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleMigrate}
                disabled={isMigrating}
                className="flex-1 rounded-xl bg-lime py-2.5 font-display text-xs font-bold uppercase tracking-wider text-midnight transition-transform hover:scale-[1.02] disabled:opacity-50"
              >
                {isMigrating ? 'Migrating Data...' : 'Migrate to Cloud'}
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="rounded-xl border border-subtle bg-surfaceElevated px-4 py-2.5 font-display text-xs font-semibold uppercase tracking-wider text-muted hover:text-white transition-colors"
              >
                Keep Local Only
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
