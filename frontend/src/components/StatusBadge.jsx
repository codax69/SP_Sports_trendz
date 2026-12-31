import { readableStatus } from '../utils/format'

const STATUS_STYLES = {
  pending_payment: 'border-ink bg-butter text-ink',
  confirmed: 'border-ink bg-cobalt text-chalk',
  packed: 'border-ink bg-cobalt text-chalk',
  shipped: 'border-ink bg-surface-muted text-ink',
  delivered: 'border-ink bg-ink text-chalk',
  paid: 'border-ink bg-pink text-ink',
  cancelled: 'border-danger bg-danger/10 text-danger',
  failed: 'border-danger bg-danger/10 text-danger',
  refund_required: 'border-ink bg-butter text-ink',
}

export default function StatusBadge({ status, label, className = '' }) {
  const tone = STATUS_STYLES[status] || 'border-ink/20 bg-surface-muted text-ink'
  const text = label || readableStatus(status)

  return (
    <span
      className={`inline-flex items-center border px-2.5 py-1 font-accent text-[0.68rem] uppercase leading-none tracking-[0.12em] ${tone} ${className}`}
    >
      {text}
    </span>
  )
}
