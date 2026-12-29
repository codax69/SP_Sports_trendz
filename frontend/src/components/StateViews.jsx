import { AlertIcon } from './Icons'
import { useGsapButton } from '../hooks/useGsapButton'

export function ErrorState({ message, onRetry }) {
  const retryRef = useGsapButton({ hoverScale: 1.02 })

  return (
    <div className="border border-danger/35 bg-danger/5 p-5 sm:p-6" role="alert">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center border border-danger/30 bg-surface-elevated text-danger">
          <AlertIcon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium leading-relaxed text-danger">{message}</p>
          {onRetry && (
            <button
              ref={retryRef}
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex min-h-10 items-center justify-center bg-danger px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-danger-hover focus-visible:outline-danger motion-reduce:transition-none"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function EmptyState({ title = 'Nothing here yet', description, action, icon }) {
  return (
    <div className="border border-ink/15 bg-surface-elevated px-6 py-10 text-left sm:p-10">
      {icon && (
        <span className="mb-4 inline-flex h-11 w-11 items-center justify-center border border-ink/15 bg-surface-muted text-ink">
          {icon}
        </span>
      )}
      <p className="font-heading text-lg font-bold text-ink sm:text-xl">{title}</p>
      {description && <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
