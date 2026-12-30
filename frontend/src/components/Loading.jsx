function SkeletonBlock({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-ink/10 motion-reduce:animate-none ${className}`}
    />
  )
}

export default function Loading({ label = 'Loading...', variant = 'spinner', count = 6 }) {
  if (variant === 'grid') {
    return (
      <div role="status" aria-live="polite" aria-label={label}>
        <span className="sr-only">{label}</span>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5">
          {Array.from({ length: count }).map((_, index) => (
            <div key={index} className="space-y-3">
              <SkeletonBlock className="aspect-[4/5] w-full" />
              <SkeletonBlock className="h-4 w-3/4" />
              <SkeletonBlock className="h-4 w-1/3" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (variant === 'detail') {
    return (
      <div role="status" aria-live="polite" aria-label={label}>
        <span className="sr-only">{label}</span>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <SkeletonBlock className="aspect-[4/5] w-full" />
          <div className="space-y-5 pt-2">
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-9 w-4/5" />
            <SkeletonBlock className="h-7 w-32" />
            <SkeletonBlock className="h-20 w-full" />
            <div className="flex gap-2">
              <SkeletonBlock className="h-11 w-14" />
              <SkeletonBlock className="h-11 w-14" />
              <SkeletonBlock className="h-11 w-14" />
            </div>
            <SkeletonBlock className="h-12 w-full" />
          </div>
        </div>
      </div>
    )
  }

  if (variant === 'list') {
    return (
      <div role="status" aria-live="polite" aria-label={label} className="space-y-3">
        <span className="sr-only">{label}</span>
        {Array.from({ length: Math.min(count, 4) }).map((_, index) => (
          <div key={index} className="flex gap-4 border border-ink/12 bg-surface-elevated p-4">
            <SkeletonBlock className="h-20 w-16 shrink-0" />
            <div className="flex-1 space-y-2.5 py-1">
              <SkeletonBlock className="h-4 w-1/2" />
              <SkeletonBlock className="h-3.5 w-1/3" />
              <SkeletonBlock className="h-4 w-1/4" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="flex min-h-40 items-center justify-center py-12" role="status" aria-live="polite" aria-label={label}>
      <div className="flex items-center gap-3 text-sm text-muted">
        <span className="h-5 w-5 animate-spin border-2 border-ink/15 border-t-ink motion-reduce:animate-none" aria-hidden="true" />
        <span>{label}</span>
      </div>
    </div>
  )
}
