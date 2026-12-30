import { Link } from 'react-router-dom'

import { useGsapButton } from '../hooks/useGsapButton'
import { usePageTitle } from '../hooks/usePageTitle'

export default function NotFound() {
  usePageTitle('Page not found')
  const shopRef = useGsapButton({ hoverScale: 1.02 })

  return (
    <section className="mx-auto flex max-w-xl flex-col items-start py-16 sm:py-24">
      <p className="font-heading text-6xl font-bold leading-none text-ink sm:text-7xl">404</p>
      <div className="mt-5 h-1 w-16 bg-atomic-tangerine-300" aria-hidden="true" />
      <h1 className="font-heading mt-6 text-2xl font-bold text-ink sm:text-3xl">Page not found</h1>
      <p className="mt-3 max-w-prose text-base leading-relaxed text-muted">
        The page you are looking for does not exist or may have moved.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          ref={shopRef}
          to="/products"
          className="inline-flex min-h-11 items-center justify-center bg-atomic-tangerine-300 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-atomic-tangerine-200 focus-visible:outline-primary motion-reduce:transition-none"
        >
          Shop sportswear
        </Link>
        <Link
          to="/"
          className="inline-flex min-h-11 items-center justify-center border border-ink/25 bg-surface-elevated px-6 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-surface-muted focus-visible:outline-primary motion-reduce:transition-none"
        >
          Go home
        </Link>
      </div>
    </section>
  )
}
