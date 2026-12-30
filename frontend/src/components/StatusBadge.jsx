import { readableStatus } from '../utils/format'

const STATUS_STYLES = {
  pending_payment: 'border-peach-glow-200/50 bg-peach-glow-900 text-peach-glow-100',
  confirmed: 'border-primary/35 bg-baltic-blue-900/50 text-steel-azure-300',
  packed: 'border-primary/35 bg-baltic-blue-900/50 text-steel-azure-300',
  shipped: 'border-ink/25 bg-surface-muted text-ink',
  delivered: 'border-ink bg-ink text-white',
  paid: 'border-primary bg-primary text-white',
  cancelled: 'border-danger/40 bg-danger/5 text-danger',
  failed: 'border-danger/40 bg-danger/5 text-danger',
  refund_required: 'border-danger/50 bg-atomic-tangerine-900 text-atomic-tangerine-200',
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
