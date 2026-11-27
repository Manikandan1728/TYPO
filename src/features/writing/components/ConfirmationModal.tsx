import { useEffect, useRef, type ReactNode } from 'react'

interface ConfirmationModalProps {
  isOpen: boolean
  title: string
  description: string
  confirmText?: string
  cancelText?: string
  variant?: 'danger' | 'warning' | 'primary'
  onConfirm: () => void
  onCancel: () => void
  children?: ReactNode
}

export function ConfirmationModal({
  isOpen,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'primary',
  onConfirm,
  onCancel,
  children,
}: ConfirmationModalProps) {
  const confirmBtnRef = useRef<HTMLButtonElement>(null)

  // Auto-focus and listen for Escape key
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCancel()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    confirmBtnRef.current?.focus()

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onCancel])

  if (!isOpen) return null

  const confirmBtnStyles =
    variant === 'danger'
      ? 'bg-red-500/20 text-red-400 border border-red-500/40 hover:bg-red-500/30'
      : variant === 'warning'
      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
      : 'bg-lime text-midnight font-semibold hover:brightness-110'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm animate-fade-in"
    >
      <div className="w-full max-w-md rounded-lg border border-subtle bg-surface p-6 shadow-2xl">
        <h3 id="modal-title" className="font-display text-lg font-bold text-white">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {description}
        </p>
        {children && <div className="mt-4">{children}</div>}
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-subtle px-4 py-2 text-xs font-medium text-muted transition-colors hover:border-white/20 hover:text-white"
          >
            {cancelText}
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            onClick={onConfirm}
            className={`rounded-md px-4 py-2 text-xs transition-all ${confirmBtnStyles}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
