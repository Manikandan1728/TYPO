import { useState, useEffect } from 'react'
import type { EssayTopic, WritingCategory, WritingDifficulty } from '../types/writing.types'
import { CATEGORY_LABELS, DIFFICULTY_LABELS } from '../types/writing.types'
import { localTopicProvider } from '../services/localTopicProvider'

interface TopicSelectorModalProps {
  isOpen: boolean
  onClose: () => void
  onSelectTopic: (topic: EssayTopic) => void
  currentTopicId?: string
}

export function TopicSelectorModal({
  isOpen,
  onClose,
  onSelectTopic,
  currentTopicId,
}: TopicSelectorModalProps) {
  const [topics, setTopics] = useState<EssayTopic[]>([])
  const [selectedCategory, setSelectedCategory] = useState<WritingCategory | 'all'>('all')
  const [selectedDifficulty, setSelectedDifficulty] = useState<WritingDifficulty | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [isCreatingCustom, setIsCreatingCustom] = useState(false)
  const [customTitle, setCustomTitle] = useState('')
  const [customDescription, setCustomDescription] = useState('')
  const [customCategory, setCustomCategory] = useState<WritingCategory>('general')
  const [customDifficulty, setCustomDifficulty] = useState<WritingDifficulty>('intermediate')

  useEffect(() => {
    if (isOpen) {
      localTopicProvider
        .getTopics({
          category: selectedCategory,
          difficulty: selectedDifficulty,
          searchQuery,
        })
        .then(setTopics)
    }
  }, [isOpen, selectedCategory, selectedDifficulty, searchQuery])

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customTitle.trim() || !customDescription.trim()) return

    const created = await localTopicProvider.addCustomTopic({
      title: customTitle.trim(),
      description: customDescription.trim(),
      category: customCategory,
      difficulty: customDifficulty,
      suggestedDuration: 1200,
      suggestedWordTarget: 350,
      writingGuidance: ['Original user-defined essay prompt.'],
    })

    onSelectTopic(created)
    setIsCreatingCustom(false)
    onClose()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="topic-selector-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-md animate-fade-in"
    >
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-xl border border-subtle bg-surface shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-subtle px-6 py-4">
          <div>
            <h2 id="topic-selector-title" className="font-display text-lg font-bold text-white">
              Essay Topic Library
            </h2>
            <p className="text-xs text-muted">
              Choose from 100+ curated prompts across 10 categories or craft your own prompt.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted transition-colors hover:text-white"
            aria-label="Close dialog"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Filters and search */}
        {!isCreatingCustom ? (
          <>
            <div className="flex flex-wrap items-center gap-3 border-b border-subtle px-6 py-3">
              <input
                type="text"
                placeholder="Search topics by keyword..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-w-[220px] flex-1 rounded-md border border-subtle bg-midnight px-3 py-1.5 text-xs text-white placeholder-muted focus:border-lime focus:outline-none"
              />

              {/* Category select */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as WritingCategory | 'all')}
                className="rounded-md border border-subtle bg-midnight px-3 py-1.5 text-xs text-white focus:border-lime focus:outline-none"
              >
                <option value="all">All Categories (10)</option>
                {Object.entries(CATEGORY_LABELS).map(([catKey, label]) => (
                  <option key={catKey} value={catKey}>
                    {label}
                  </option>
                ))}
              </select>

              {/* Difficulty select */}
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value as WritingDifficulty | 'all')}
                className="rounded-md border border-subtle bg-midnight px-3 py-1.5 text-xs text-white focus:border-lime focus:outline-none"
              >
                <option value="all">All Difficulties</option>
                {Object.entries(DIFFICULTY_LABELS).map(([diffKey, label]) => (
                  <option key={diffKey} value={diffKey}>
                    {label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setIsCreatingCustom(true)}
                className="inline-flex items-center gap-1 rounded border border-lime/40 bg-lime/10 px-3 py-1.5 text-xs font-semibold text-lime transition-colors hover:bg-lime/20"
              >
                <span>+ Custom Topic</span>
              </button>
            </div>

            {/* Topic List */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <div className="mb-2 text-xs font-mono text-muted">
                Showing {topics.length} topic{topics.length === 1 ? '' : 's'}
              </div>
              <div className="grid gap-3">
                {topics.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-lg border p-4 transition-all ${
                      item.id === currentTopicId
                        ? 'border-lime/60 bg-lime/5'
                        : 'border-subtle bg-surface-elevated/40 hover:border-white/20'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-surface-elevated px-2 py-0.5 font-mono text-[10px] text-lime font-medium">
                          {CATEGORY_LABELS[item.category]}
                        </span>
                        <span className="rounded border border-subtle px-1.5 py-0.5 font-mono text-[10px] text-muted capitalize">
                          {DIFFICULTY_LABELS[item.difficulty]}
                        </span>
                        {item.id === currentTopicId && (
                          <span className="font-mono text-[10px] font-semibold text-lime">
                            Current Topic
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTopic(item)
                          onClose()
                        }}
                        className="rounded bg-white/10 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-lime hover:text-midnight"
                      >
                        Select Topic
                      </button>
                    </div>

                    <h3 className="mt-2 font-display text-base font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      {item.description}
                    </p>
                  </div>
                ))}

                {topics.length === 0 && (
                  <div className="py-12 text-center text-sm text-muted">
                    No topics found matching your criteria. Try adjusting the category or search query.
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          /* Custom Topic Creation Form */
          <form onSubmit={handleCreateCustom} className="flex-1 overflow-y-auto p-6">
            <h3 className="font-display text-base font-bold text-white">
              Create a Custom Essay Topic
            </h3>
            <p className="mt-1 text-xs text-muted">
              Define your own essay prompt for independent composition practice.
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted">Topic Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. The Ethical Responsibility of Open-Source Contributors"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="mt-1 w-full rounded border border-subtle bg-midnight px-3 py-2 text-sm text-white placeholder-muted focus:border-lime focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted">Prompt Description</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Explain what the essay should argue, analyze, or explore..."
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  className="mt-1 w-full rounded border border-subtle bg-midnight px-3 py-2 text-sm text-white placeholder-muted focus:border-lime focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted">Category</label>
                  <select
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value as WritingCategory)}
                    className="mt-1 w-full rounded border border-subtle bg-midnight px-3 py-2 text-xs text-white focus:border-lime focus:outline-none"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([catKey, label]) => (
                      <option key={catKey} value={catKey}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted">Difficulty</label>
                  <select
                    value={customDifficulty}
                    onChange={(e) => setCustomDifficulty(e.target.value as WritingDifficulty)}
                    className="mt-1 w-full rounded border border-subtle bg-midnight px-3 py-2 text-xs text-white focus:border-lime focus:outline-none"
                  >
                    {Object.entries(DIFFICULTY_LABELS).map(([diffKey, label]) => (
                      <option key={diffKey} value={diffKey}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-subtle pt-4">
              <button
                type="button"
                onClick={() => setIsCreatingCustom(false)}
                className="rounded px-4 py-2 text-xs text-muted hover:text-white"
              >
                Back to Library
              </button>
              <button
                type="submit"
                className="rounded bg-lime px-4 py-2 text-xs font-semibold text-midnight hover:brightness-110"
              >
                Save and Select
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
