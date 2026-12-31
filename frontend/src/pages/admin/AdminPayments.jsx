import { useCallback, useEffect, useState } from 'react'

import { Link } from 'react-router-dom'

import { api, extractError } from '../../api/client'
import Loading from '../../components/Loading'
import { EmptyState, ErrorState } from '../../components/StateViews'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate, formatPrice, readableStatus } from '../../utils/format'

export default function AdminPayments() {
  usePageTitle('Admin payments')
  const [tab, setTab] = useState('payments')
  const [payments, setPayments] = useState([])
  const [webhooks, setWebhooks] = useState([])
  const [state, setState] = useState({ loading: true, error: null })

  const load = useCallback(() => {
    setState({ loading: true, error: null })
    Promise.all([
      api.get('/admin/payments/'),
      api.get('/admin/webhook-events/'),
    ])
      .then(([payRes, hookRes]) => {
        setPayments(payRes.data.results || payRes.data)
        setWebhooks(hookRes.data.results || hookRes.data)
        setState({ loading: false, error: null })
      })
      .catch((error) => {
        setState({ loading: false, error: extractError(error) })
      })
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([
      api.get('/admin/payments/'),
      api.get('/admin/webhook-events/'),
    ])
      .then(([payRes, hookRes]) => {
        if (!active) return
        setPayments(payRes.data.results || payRes.data)
        setWebhooks(hookRes.data.results || hookRes.data)
        setState({ loading: false, error: null })
      })
      .catch((error) => {
        if (active) setState({ loading: false, error: extractError(error) })
      })
    return () => { active = false }
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-ink sm:text-3xl">Payments</h1>
        <p className="mt-1 text-sm text-muted">Gateway transactions and processed webhook events.</p>
      </div>

      <div className="flex gap-2 border-b border-ink/15">
        <button
          type="button"
          onClick={() => setTab('payments')}
          className={`border-b-2 px-4 py-2 text-sm font-semibold ${tab === 'payments' ? 'border-atomic-tangerine-300 text-ink' : 'border-transparent text-muted'}`}
        >
          Payments ({payments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('webhooks')}
          className={`border-b-2 px-4 py-2 text-sm font-semibold ${tab === 'webhooks' ? 'border-atomic-tangerine-300 text-ink' : 'border-transparent text-muted'}`}
        >
          Webhooks ({webhooks.length})
        </button>
      </div>

      {state.error && <ErrorState message={state.error} onRetry={load} />}
      {state.loading && <Loading variant="list" label="Loading payment records..." />}

      {!state.loading && tab === 'payments' && (
        payments.length === 0 ? (
          <EmptyState title="No payments yet" description="Gateway payment records will appear here." />
        ) : (
          <div className="overflow-x-auto border border-ink/15 bg-surface-elevated">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink/15 bg-surface-muted font-accent text-xs uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Gateway IDs</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-semibold">
                      <Link to={`/admin/orders/${p.order_number}`} className="text-primary hover:underline">
                        {p.order_number}
                      </Link>
                      <div className="text-xs font-normal text-muted">{p.customer_email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      <div>Order: {p.gateway_order_id || '-'}</div>
                      <div>Payment: {p.gateway_payment_id || '-'}</div>
                    </td>
                    <td className="px-4 py-3">{readableStatus(p.status)}</td>
                    <td className="px-4 py-3 text-right font-semibold">{formatPrice(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {!state.loading && tab === 'webhooks' && (
        webhooks.length === 0 ? (
          <EmptyState title="No webhook events" description="Processed Razorpay webhook events appear here." />
        ) : (
          <div className="overflow-x-auto border border-ink/15 bg-surface-elevated">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink/15 bg-surface-muted font-accent text-xs uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="px-4 py-3">Event ID</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Processed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {webhooks.map((w) => (
                  <tr key={w.id}>
                    <td className="px-4 py-3 font-medium text-ink">{w.event_id}</td>
                    <td className="px-4 py-3 text-muted">{w.event_type}</td>
                    <td className="px-4 py-3 text-muted">{formatDate(w.processed_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  )
}
