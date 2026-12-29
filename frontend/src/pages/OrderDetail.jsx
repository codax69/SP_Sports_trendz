import { useCallback, useEffect, useState } from 'react'

import { Link, useParams } from 'react-router-dom'

import { api, extractError } from '../api/client'
import Loading from '../components/Loading'
import { ErrorState } from '../components/StateViews'
import { usePageTitle } from '../hooks/usePageTitle'
import { formatDate, formatPrice, getImageUrl, readableStatus } from '../utils/format'

const STEPS = ['pending_payment', 'confirmed', 'packed', 'shipped', 'delivered']

export default function OrderDetail() {
  const { orderNumber } = useParams()
  const [order, setOrder] = useState(null)
  const [state, setState] = useState({ loading: true, error: null, actionError: null, cancelling: false })

  usePageTitle(orderNumber ? `Order ${orderNumber}` : 'Order')

  const loadOrder = useCallback(async () => {
    try {
      const { data } = await api.get(`/orders/${orderNumber}/`)
      setOrder(data)
      setState((prev) => ({ ...prev, loading: false, error: null }))
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: extractError(error) }))
    }
  }, [orderNumber])

  useEffect(() => {
    loadOrder()
  }, [loadOrder])

  const handleCancel = async () => {
    setState((prev) => ({ ...prev, cancelling: true, actionError: null }))
    try {
      await api.post(`/orders/${orderNumber}/cancel/`, {})
      await loadOrder()
    } catch (error) {
      setState((prev) => ({ ...prev, actionError: extractError(error) }))
    } finally {
      setState((prev) => ({ ...prev, cancelling: false }))
    }
  }

  if (state.loading) return <Loading label="Loading order..." />
  if (state.error) return <ErrorState message={state.error} onRetry={loadOrder} />
  if (!order) return null

  const currentStep = STEPS.indexOf(order.order_status)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/orders" className="text-sm font-semibold text-red-600 hover:underline">← All orders</Link>
          <h1 className="mt-1 text-2xl font-extrabold text-gray-900">Order {order.order_number}</h1>
          <p className="text-xs text-gray-500">Placed {formatDate(order.created_at)}</p>
        </div>
        {order.order_status === 'pending_payment' && (
          <Link to={`/orders/${order.order_number}/result?status=pending`} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700">
            Complete payment
          </Link>
        )}
      </div>

      {state.actionError && <ErrorState message={state.actionError} />}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-gray-900">Status</h2>
          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-900">
            {readableStatus(order.order_status)} · {readableStatus(order.payment_status)}
          </span>
        </div>
        {order.order_status === 'cancelled' ? (
          <p className="mt-3 text-sm text-red-700">This order was cancelled. Reserved stock has been restored.</p>
        ) : (
          <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {STEPS.map((step, index) => (
              <li key={step} className={`rounded-lg border p-2 text-center text-xs font-semibold ${index <= currentStep ? 'border-red-300 bg-red-50 text-red-800' : 'border-gray-200 text-gray-400'}`}>
                {readableStatus(step)}
              </li>
            ))}
          </ol>
        )}
        {order.payment_status === 'refund_required' && (
          <p className="mt-3 text-sm text-amber-800">A payment arrived after cancellation and is flagged for manual refund.</p>
        )}
        {order.tracking_url && (
          <p className="mt-3 text-sm">
            Tracking: <a href={order.tracking_url} target="_blank" rel="noreferrer" className="font-semibold text-red-600 hover:underline">{order.courier_name || order.tracking_number || 'Track shipment'}</a>
          </p>
        )}
        {order.is_cancellable && (
          <button type="button" disabled={state.cancelling} onClick={handleCancel} className="mt-4 rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">
            {state.cancelling ? 'Cancelling...' : 'Cancel order'}
          </button>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="text-base font-bold text-gray-900">Items</h2>
          <div className="mt-4 space-y-3">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center gap-3 border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                <img src={getImageUrl(item.image_url)} alt={item.name} loading="lazy" className="h-16 w-16 rounded-lg bg-gray-100 object-cover" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-900">{item.name}</p>
                  <p className="text-xs text-gray-600">Size: {item.size} · Color: {item.color} · Qty: {item.quantity}</p>
                </div>
                <span className="text-sm font-bold text-gray-900">{formatPrice(item.total)}</span>
              </div>
            ))}
          </div>
        </section>

        <aside className="h-fit space-y-5 rounded-xl border border-gray-200 bg-white p-5">
          <div>
            <h2 className="text-base font-bold text-gray-900">Totals</h2>
            <div className="mt-3 space-y-1 text-sm text-gray-700">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
              <div className="flex justify-between"><span>Shipping</span><span>{formatPrice(order.shipping_charge)}</span></div>
              <div className="flex justify-between"><span>Tax</span><span>{formatPrice(order.tax_amount)}</span></div>
              <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-extrabold text-gray-900">
                <span>Total</span><span>{formatPrice(order.total_amount)}</span>
              </div>
              <p className="pt-1 text-xs text-gray-500">Payment: {readableStatus(order.payment_method)}</p>
            </div>
          </div>
          <div className="border-t border-gray-200 pt-4">
            <h2 className="text-base font-bold text-gray-900">Delivery address</h2>
            <p className="mt-2 text-sm text-gray-700">{order.address_name}</p>
            <p className="text-sm text-gray-600">{order.address_line}</p>
            <p className="text-sm text-gray-600">{order.address_city}, {order.address_state} {order.address_pincode}</p>
            <p className="text-sm text-gray-600">{order.address_country} · {order.address_phone}</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
