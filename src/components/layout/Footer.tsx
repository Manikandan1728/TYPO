const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="border-t border-subtle px-6 py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
        <p className="font-display text-sm font-semibold tracking-tight text-white">
          wordpace
        </p>
        <p className="text-xs text-muted">
          &copy; {CURRENT_YEAR} Wordpace. Crafted for writers and
          racers.
        </p>
      </div>
    </footer>
  )
}
