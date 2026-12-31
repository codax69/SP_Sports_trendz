import { useCallback, useEffect, useState } from 'react'

import { Link, useParams } from 'react-router-dom'

import { api, extractError } from '../../api/client'
import Loading from '../../components/Loading'
import { ErrorState } from '../../components/StateViews'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate, formatPrice, getSafeExternalUrl, readableStatus } from '../../utils/format'

export default function AdminOrderDetail() {
  const { orderNumber } = useParams()
  usePageTitle(`Order ${orderNumber}`)
  const [order, setOrder] = useState(null)
  const [state, setState] = useState({ loading: true, error: null, busy: false, notice: null })
  const [tracking, setTracking] = useState({ courier_name: '', tracking_number: '', tracking_url: '' })

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }))
    try {
      const res = await api.get(`/admin/orders/${orderNumber}/`)
      setOrder(res.data)
      setTracking({
        courier_name: res.data.courier_name || '',
        tracking_number: res.data.tracking_number || '',
        tracking_url: res.data.tracking_url || '',
      })
      setState((prev) => ({ ...prev, loading: false, error: null }))
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: extractError(error) }))
    }
  }, [orderNumber])

  useEffect(() => {
    load()
  }, [load])

  const runAction = async (fn, message) => {
    setState((prev) => ({ ...prev, busy: true, error: null, notice: null }))
    try {
      const res = await fn()
      setOrder(res.data)
      setState((prev) => ({ ...prev, busy: false, notice: message }))
    } catch (error) {
      setState((prev) => ({ ...prev, busy: false, error: extractError(error) }))
    }
  }

  if (state.loading) return <Loading label="Loading order..." />
  if (state.error && !order) return <ErrorState message={state.error} onRetry={load} />
  if (!order) return null

  const safeTrackingUrl = getSafeExternalUrl(order.tracking_url)
  const canMarkCodPaid =
    order.payment_method === 'cod' &&
    order.payment_status === 'cod_pending' &&
    order.order_status === 'confirmed'
  const canMarkRefunded =
    order.payment_status === 'refund_required' || order.payment_status === 'paid'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/admin/orders" className="text-xs font-semibold text-primary hover:underline">
            Back to orders
          </Link>
          <h1 className="mt-1 font-heading text-2xl font-bold text-ink">{order.order_number}</h1>
          <p className="text-xs text-muted">Placed {formatDate(order.created_at)}</p>
        </div>
        <div className="text-right">
          <p className="font-heading text-xl font-bold text-ink">{formatPrice(order.total_amount)}</p>
          <p className="text-xs text-muted">
            {readableStatus(order.order_status)} · {readableStatus(order.payment_status)}
          </p>
        </div>
      </div>

      {state.error && <ErrorState message={state.error} />}
      {state.notice && (
        <div className="border border-primary/30 bg-primary/5 p-3 text-sm font-medium text-ink" role="status">
          {state.notice}
        </div>
      )}

      <section className="border border-ink/15 bg-surface-elevated p-4 sm:p-6">
        <h2 className="font-heading text-lg font-semibold text-ink">Order actions</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {order.allowed_transitions.map((nextStatus) => (
            <button
              key={nextStatus}
              type="button"
              disabled={state.busy}
              onClick={() =>
                runAction(
                  () => api.post(`/admin/orders/${order.order_number}/status/`, { order_status: nextStatus }),
                  `Order updated to ${readableStatus(nextStatus)}.`
                )
              }
              className="bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              Mark {readableStatus(nextStatus)}
            </button>
          ))}
          {canMarkCodPaid && (
            <button
              type="button"
              disabled={state.busy}
              onClick={() =>
                runAction(
                  () => api.post(`/admin/orders/${order.order_number}/mark-cod-paid/`),
                  'COD payment marked as paid.'
                )
              }
              className="border border-ink/25 bg-surface-elevated px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-60"
            >
              Mark COD paid
            </button>
          )}
          {canMarkRefunded && (
            <button
              type="button"
              disabled={state.busy}
              onClick={() =>
                runAction(
                  () => api.post(`/admin/orders/${order.order_number}/mark-refunded/`),
                  'Order marked as refunded.'
                )
              }
              className="border border-danger/35 bg-surface-elevated px-4 py-2 text-sm font-semibold text-danger hover:bg-danger/5 disabled:opacity-60"
            >
              Mark refunded
            </button>
          )}
          {order.is_cancellable && (
            <button
              type="button"
              disabled={state.busy}
              onClick={() =>
                runAction(
                  () => api.post(`/admin/orders/${order.order_number}/cancel/`),
                  'Order cancelled and stock restored.'
                )
              }
              className="bg-danger px-4 py-2 text-sm font-semibold text-white hover:bg-danger-hover disabled:opacity-60"
            >
              Cancel order
            </button>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border border-ink/15 bg-surface-elevated p-4 sm:p-6">
          <h2 className="font-heading text-lg font-semibold text-ink">Shipment tracking</h2>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              runAction(
                () => api.put(`/admin/orders/${order.order_number}/tracking/`, tracking),
                'Tracking details saved.'
              )
            }}
            className="mt-4 space-y-3"
          >
            <div>
              <label htmlFor="courier-name" className="block text-xs font-semibold text-ink">Courier name</label>
              <input
                id="courier-name"
                type="text"
                value={tracking.courier_name}
                onChange={(e) => setTracking({ ...tracking, courier_name: e.target.value })}
                className="mt-1 min-h-10 w-full border border-control-line bg-surface-elevated px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="tracking-number" className="block text-xs font-semibold text-ink">Tracking number</label>
              <input
                id="tracking-number"
                type="text"
                value={tracking.tracking_number}
                onChange={(e) => setTracking({ ...tracking, tracking_number: e.target.value })}
                className="mt-1 min-h-10 w-full border border-control-line bg-surface-elevated px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="tracking-url" className="block text-xs font-semibold text-ink">Tracking URL</label>
              <input
                id="tracking-url"
                type="url"
                value={tracking.tracking_url}
                onChange={(e) => setTracking({ ...tracking, tracking_url: e.target.value })}
                className="mt-1 min-h-10 w-full border border-control-line bg-surface-elevated px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={state.busy}
                className="bg-atomic-tangerine-300 px-4 py-2 text-sm font-semibold text-white hover:bg-atomic-tangerine-200 disabled:opacity-60"
              >
                Save tracking
              </button>
              {safeTrackingUrl && (
                <a href={safeTrackingUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-primary underline">
                  Open link
                </a>
              )}
            </div>
          </form>
        </section>

        <section className="border border-ink/15 bg-surface-elevated p-4 sm:p-6">
          <h2 className="font-heading text-lg font-semibold text-ink">Shipping address</h2>
          <dl className="mt-4 space-y-1 text-sm text-ink">
            <dd className="font-semibold">{order.address_name}</dd>
            <dd className="text-muted">{order.user_email} · {order.address_phone}</dd>
            <dd className="pt-2">{order.address_line}</dd>
            <dd>{order.address_city}, {order.address_state} {order.address_pincode}</dd>
            <dd>{order.address_country}</dd>
          </dl>
        </section>
      </div>

      <section className="border border-ink/15 bg-surface-elevated">
        <div className="border-b border-ink/15 px-4 py-3 sm:px-6">
          <h2 className="font-heading text-lg font-semibold text-ink">Order items</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/15 bg-surface-muted font-accent text-xs uppercase tracking-[0.08em] text-muted">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3 text-right">Qty</th>
                <th className="px-4 py-3 text-right">Unit price</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-medium text-ink">
                    {item.name}
                    <div className="text-xs text-muted">{item.size} / {item.color}</div>
                  </td>
                  <td className="px-4 py-3 text-muted">{item.sku}</td>
                  <td className="px-4 py-3 text-right">{item.quantity}</td>
                  <td className="px-4 py-3 text-right">{formatPrice(item.unit_price)}</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatPrice(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
