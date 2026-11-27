export function LoadingFallback() {
  return (
    <div
      className="flex min-h-[60vh] items-center justify-center"
      role="status"
      aria-label="Loading page"
    >
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-subtle border-t-lime" />
    </div>
  )
}
