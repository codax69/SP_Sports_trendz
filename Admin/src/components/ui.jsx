export function Button({
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}) {
  const variants = {
    primary: 'bg-primary text-surface hover:bg-primary-hover border border-primary',
    secondary:
      'bg-surface text-primary hover:bg-peach-glow-900 border border-control-line',
    danger: 'bg-danger text-surface hover:bg-danger-hover border border-danger',
  }
  return (
    <button
      type={type}
      className={`rounded-control px-4 py-2 text-sm font-medium transition-[background-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:translate-y-0 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Field({ label, children, hint, className = '' }) {
  return (
    <label className={`block space-y-1 text-sm ${className}`}>
      <span className="block font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  )
}

export const controlClass =
  'w-full rounded-control border border-control-line bg-surface-elevated px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-primary'

export function Panel({ children, className = '' }) {
  return (
    <section className={`rounded-panel border border-line bg-surface p-4 md:p-6 ${className}`}>
      {children}
    </section>
  )
}

export function ErrorAlert({ children, onRetry }) {
  if (!children) return null
  return (
    <div
      role="alert"
      className="rounded-control border border-danger bg-atomic-tangerine-900 px-4 py-3 text-sm text-danger-200"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>{children}</span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="font-medium text-danger underline underline-offset-2"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  )
}

export function SuccessNotice({ children }) {
  if (!children) return null
  return (
    <div
      role="status"
      className="rounded-control border border-steel-azure bg-steel-azure-900 px-4 py-3 text-sm text-steel-azure-300"
    >
      {children}
    </div>
  )
}

export function EmptyState({ title, description }) {
  return (
    <div className="rounded-control border border-line bg-surface-muted px-4 py-8 text-center">
      <p className="font-heading text-base text-ink">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-prose text-sm text-muted">{description}</p>}
    </div>
  )
}

export function Pagination({ data, onChange }) {
  if (!data?.count) return null
  const pageSize = data.results?.length || 20
  const current = data.next
    ? Number(new URL(data.next, window.location.origin).searchParams.get('page')) - 1
    : data.previous
      ? Number(new URL(data.previous, window.location.origin).searchParams.get('page')) + 1
      : 1
  const start = (current - 1) * pageSize + 1
  const end = Math.min(current * pageSize, data.count)
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm text-muted">
      <span>
        Showing {start}–{end} of {data.count}
      </span>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          disabled={!data.previous}
          onClick={() => onChange(new URL(data.previous, window.location.origin).search)}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          disabled={!data.next}
          onClick={() => onChange(new URL(data.next, window.location.origin).search)}
        >
          Next
        </Button>
      </div>
    </div>
  )
}

export function Modal({ title, children, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-steel-azure-100/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-2xl rounded-panel border border-line bg-surface p-4 shadow-lg md:p-6">
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-line pb-3">
          <h2 className="font-heading text-xl text-ink">{title}</h2>
          <Button variant="secondary" onClick={onClose} aria-label="Close dialog">
            Close
          </Button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function StatusText({ value }) {
  return <span className="font-medium text-ink">{String(value || '—').replace(/_/g, ' ')}</span>
}
