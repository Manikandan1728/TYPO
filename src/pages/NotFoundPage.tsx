import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'

export function NotFoundPage() {
  return (
    <section className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-6 text-center">
      <h1 className="font-display text-hero font-bold tracking-tighter text-white">
        4<span className="text-lime">0</span>4
      </h1>
      <p className="mt-4 text-lg text-muted">
        This page doesn&rsquo;t exist — yet.
      </p>
      <Link to="/" className="mt-8">
        <Button variant="secondary" size="md">
          Return home
        </Button>
      </Link>
    </section>
  )
}
