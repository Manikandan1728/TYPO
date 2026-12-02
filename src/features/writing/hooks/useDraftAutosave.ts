import { useState, useEffect, useRef, useCallback } from 'react'
import type { WritingDraft } from '../types/writing.types'
import { localWritingRepository } from '../services/writingRepository'

const AUTOSAVE_DEBOUNCE_MS = 1200

export function useDraftAutosave(draft: WritingDraft | null, enabled: boolean = true) {
  const [lastSaved, setLastSaved] = useState<number | null>(draft?.savedAt || null)
  const [isSaving, setIsSaving] = useState(false)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const pendingDraftRef = useRef<WritingDraft | null>(null)
  const timeoutIdRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const performSave = useCallback(async (draftToSave: WritingDraft) => {
    try {
      setIsSaving(true)
      const toPersist: WritingDraft = {
        ...draftToSave,
        savedAt: Date.now(),
        lastActiveAt: Date.now(),
      }
      await localWritingRepository.saveDraft(toPersist)
      setLastSaved(toPersist.savedAt)
      setHasUnsavedChanges(false)
      setSaveError(null)
    } catch (err) {
      console.warn('Autosave error:', err)
      setSaveError('Failed to save draft locally. Check browser storage permissions.')
    } finally {
      setIsSaving(false)
    }
  }, [])

  // Schedule debounced save when draft changes
  useEffect(() => {
    if (!enabled || !draft || draft.state === 'idle' || draft.state === 'submitted') {
      return
    }

    pendingDraftRef.current = draft
    setHasUnsavedChanges(true)

    if (timeoutIdRef.current) {
      clearTimeout(timeoutIdRef.current)
    }

    timeoutIdRef.current = setTimeout(() => {
      if (pendingDraftRef.current) {
        performSave(pendingDraftRef.current)
      }
    }, AUTOSAVE_DEBOUNCE_MS)

    return () => {
      if (timeoutIdRef.current) {
        clearTimeout(timeoutIdRef.current)
      }
    }
  }, [draft, enabled, performSave])

  // Flush on page unload or tab close
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (pendingDraftRef.current && hasUnsavedChanges) {
        // Synchronous storage attempt before unload
        try {
          localStorage.setItem('typo_active_draft_v1', JSON.stringify({
            ...pendingDraftRef.current,
            savedAt: Date.now(),
          }))
        } catch {
          // Ignore
        }
      }
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [hasUnsavedChanges])

  const flushNow = useCallback(async () => {
    if (pendingDraftRef.current) {
      if (timeoutIdRef.current) clearTimeout(timeoutIdRef.current)
      await performSave(pendingDraftRef.current)
    }
  }, [performSave])

  return {
    lastSaved,
    isSaving,
    hasUnsavedChanges,
    saveError,
    flushNow,
  }
}
