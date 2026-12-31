import { useCallback, useEffect, useState } from 'react'

import { Link, useSearchParams } from 'react-router-dom'

import { api, extractError } from '../../api/client'
import Loading from '../../components/Loading'
import { EmptyState, ErrorState } from '../../components/StateViews'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate, formatPrice, readableStatus } from '../../utils/format'

const ORDER_STATUSES = ['pending_payment', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled']
const PAYMENT_STATUSES = ['pending', 'cod_pending', 'paid', 'failed', 'refund_required', 'refunded']

export default function AdminOrders() {
  usePageTitle('Admin orders')
  const [params, setParams] = useSearchParams()
  const [result, setResult] = useState({ results: [], count: 0, next: null, previous: null })
  const [state, setState] = useState({ loading: true, error: null })
  const [searchInput, setSearchInput] = useState(params.get('search') || '')

  const page = Number(params.get('page') || 1)
  const orderStatus = params.get('order_status') || ''
  const paymentStatus = params.get('payment_status') || ''

  const load = useCallback(() => {
    setState({ loading: true, error: null })
    const query = { page }
    const search = params.get('search') || ''
    if (search) query.search = search
    if (orderStatus) query.order_status = orderStatus
    if (paymentStatus) query.payment_status = paymentStatus
    api.get('/admin/orders/', { params: query })
      .then((res) => {
        setResult(res.data)
        setState({ loading: false, error: null })
      })
      .catch((error) => {
        setState({ loading: false, error: extractError(error) })
      })
  }, [params, page, orderStatus, paymentStatus])

  useEffect(() => {
    let active = true
    const query = { page }
    const search = params.get('search') || ''
    if (search) query.search = search
    if (orderStatus) query.order_status = orderStatus
    if (paymentStatus) query.payment_status = paymentStatus
    api.get('/admin/orders/', { params: query })
      .then((res) => {
        if (!active) return
        setResult(res.data)
        setState({ loading: false, error: null })
      })
      .catch((error) => {
        if (active) setState({ loading: false, error: extractError(error) })
      })
    return () => { active = false }
  }, [params, page, orderStatus, paymentStatus])

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setParams(next)
  }

  const handleSearch = (event) => {
    event.preventDefault()
    updateParam('search', searchInput.trim())
  }

  const changePage = (newPage) => {
    const next = new URLSearchParams(params)
    next.set('page', String(newPage))
    setParams(next)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-ink sm:text-3xl">Orders</h1>
        <p className="mt-1 text-sm text-muted">Track fulfillment, update statuses, and verify payments.</p>
      </div>

      <form onSubmit={handleSearch} className="grid gap-3 border border-ink/15 bg-surface-elevated p-4 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label htmlFor="admin-order-search" className="block text-xs font-semibold text-ink">Search</label>
          <div className="mt-1 flex gap-2">
            <input
              id="admin-order-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Order #, customer email, tracking"
              className="min-h-10 w-full border border-control-line bg-surface-elevated px-3 py-2 text-sm text-ink"
            />
            <button type="submit" className="min-h-10 bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">
              Search
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="admin-order-status" className="block text-xs font-semibold text-ink">Order status</label>
          <select
            id="admin-order-status"
            value={orderStatus}
            onChange={(e) => updateParam('order_status', e.target.value)}
            className="mt-1 min-h-10 w-full border border-control-line bg-surface-elevated px-3 py-2 text-sm text-ink"
          >
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{readableStatus(s)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="admin-payment-status" className="block text-xs font-semibold text-ink">Payment status</label>
          <select
            id="admin-payment-status"
            value={paymentStatus}
            onChange={(e) => updateParam('payment_status', e.target.value)}
            className="mt-1 min-h-10 w-full border border-control-line bg-surface-elevated px-3 py-2 text-sm text-ink"
          >
            <option value="">All payments</option>
            {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{readableStatus(s)}</option>)}
          </select>
        </div>
      </form>

      {state.loading && <Loading variant="list" label="Loading orders..." />}
      {state.error && <ErrorState message={state.error} onRetry={load} />}

      {!state.loading && !state.error && result.results.length === 0 && (
        <EmptyState title="No matching orders" description="Try clearing your filters or search query." />
      )}

      {!state.loading && !state.error && result.results.length > 0 && (
        <>
          <div className="overflow-x-auto border border-ink/15 bg-surface-elevated">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink/15 bg-surface-muted font-accent text-xs uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Order status</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {result.results.map((order) => (
                  <tr key={order.id} className="hover:bg-surface-muted/60">
                    <td className="px-4 py-3 font-semibold">
                      <Link to={`/admin/orders/${order.order_number}`} className="text-primary hover:underline">
                        {order.order_number}
                      </Link>
                      <div className="text-xs font-normal text-muted">{formatDate(order.created_at)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink">{order.user_name || order.address_name}</div>
                      <div className="text-xs text-muted">{order.user_email}</div>
                    </td>
                    <td className="px-4 py-3">{readableStatus(order.order_status)}</td>
                    <td className="px-4 py-3">
                      <div>{readableStatus(order.payment_status)}</div>
                      <div className="text-xs uppercase text-muted">{order.payment_method}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">{formatPrice(order.total_amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {(result.previous || result.next) && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">{result.count} total orders</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!result.previous}
                  onClick={() => changePage(page - 1)}
                  className="border border-ink/25 bg-surface-elevated px-3 py-1.5 font-semibold disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!result.next}
                  onClick={() => changePage(page + 1)}
                  className="border border-ink/25 bg-surface-elevated px-3 py-1.5 font-semibold disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
