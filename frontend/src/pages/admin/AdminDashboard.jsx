import { useCallback, useEffect, useState } from 'react'

import { Link } from 'react-router-dom'

import { api, extractError } from '../../api/client'
import Loading from '../../components/Loading'
import { EmptyState, ErrorState } from '../../components/StateViews'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate, formatPrice, readableStatus } from '../../utils/format'

export default function AdminDashboard() {
  usePageTitle('Admin dashboard')
  const [data, setData] = useState(null)
  const [state, setState] = useState({ loading: true, error: null })

  const load = useCallback(() => {
    setState({ loading: true, error: null })
    api.get('/admin/dashboard/')
      .then((res) => {
        setData(res.data)
        setState({ loading: false, error: null })
      })
      .catch((error) => {
        setState({ loading: false, error: extractError(error) })
      })
  }, [])

  useEffect(() => {
    let active = true
    api.get('/admin/dashboard/')
      .then((res) => {
        if (!active) return
        setData(res.data)
        setState({ loading: false, error: null })
      })
      .catch((error) => {
        if (active) setState({ loading: false, error: extractError(error) })
      })
    return () => { active = false }
  }, [])

  if (state.loading) return <Loading label="Loading dashboard..." />
  if (state.error) return <ErrorState message={state.error} onRetry={load} />
  if (!data) return null

  const metrics = [
    { label: 'Paid revenue', value: formatPrice(data.paid_revenue) },
    { label: 'Today revenue', value: formatPrice(data.today_revenue) },
    { label: 'COD pending', value: formatPrice(data.pending_cod_total) },
    { label: 'Total orders', value: String(data.order_count) },
    { label: 'Today orders', value: String(data.today_orders) },
    { label: 'Customers', value: String(data.customer_count) },
    { label: 'Products', value: String(data.product_count) },
    { label: 'Low stock', value: String(data.low_stock_count) },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-bold text-ink sm:text-3xl">Store overview</h1>
        <p className="mt-1 text-sm text-muted">Sales, order pipeline, and inventory alerts.</p>
      </div>

      <section aria-label="Key metrics" className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {metrics.map((item) => (
          <div key={item.label} className="border border-ink/15 bg-surface-elevated p-4">
            <p className="font-accent text-xs uppercase tracking-[0.12em] text-muted">{item.label}</p>
            <p className="mt-2 font-heading text-xl font-bold text-ink sm:text-2xl">{item.value}</p>
          </div>
        ))}
      </section>

      {(data.refund_required_count > 0 || data.cod_pending_count > 0) && (
        <section className="grid gap-4 sm:grid-cols-2">
          {data.refund_required_count > 0 && (
            <div className="border border-danger/35 bg-danger/5 p-4">
              <p className="text-sm font-semibold text-danger">
                {data.refund_required_count} order(s) require refund review.
              </p>
              <Link to="/admin/orders?payment_status=refund_required" className="mt-2 inline-block text-xs font-semibold text-ink underline">
                View refund queue
              </Link>
            </div>
          )}
          {data.cod_pending_count > 0 && (
            <div className="border border-ink/15 bg-surface-elevated p-4">
              <p className="text-sm font-semibold text-ink">
                {data.cod_pending_count} confirmed COD order(s) awaiting collection.
              </p>
              <Link to="/admin/orders?payment_status=cod_pending" className="mt-2 inline-block text-xs font-semibold text-primary underline">
                View COD orders
              </Link>
            </div>
          )}
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl font-semibold text-ink">Recent orders</h2>
            <Link to="/admin/orders" className="text-sm font-semibold text-primary hover:underline">
              View all
            </Link>
          </div>
          {data.recent_orders.length === 0 ? (
            <EmptyState title="No orders yet" description="Orders will appear here once customers check out." />
          ) : (
            <div className="overflow-x-auto border border-ink/15 bg-surface-elevated">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ink/15 bg-surface-muted font-accent text-xs uppercase tracking-[0.08em] text-muted">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {data.recent_orders.map((order) => (
                    <tr key={order.id} className="hover:bg-surface-muted/60">
                      <td className="px-4 py-3 font-semibold">
                        <Link to={`/admin/orders/${order.order_number}`} className="text-primary hover:underline">
                          {order.order_number}
                        </Link>
                        <div className="text-xs font-normal text-muted">{formatDate(order.created_at)}</div>
                      </td>
                      <td className="px-4 py-3 text-ink">{order.user_name || order.user_email}</td>
                      <td className="px-4 py-3">{readableStatus(order.order_status)}</td>
                      <td className="px-4 py-3 text-right font-semibold">{formatPrice(order.total_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl font-semibold text-ink">Low stock</h2>
            <Link to="/admin/products" className="text-sm font-semibold text-primary hover:underline">
              Manage stock
            </Link>
          </div>
          {data.low_stock_variants.length === 0 ? (
            <EmptyState title="Stock is healthy" description="No variants are at or below 5 units." />
          ) : (
            <div className="overflow-x-auto border border-ink/15 bg-surface-elevated">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ink/15 bg-surface-muted font-accent text-xs uppercase tracking-[0.08em] text-muted">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Variant</th>
                    <th className="px-4 py-3 text-right">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {data.low_stock_variants.map((variant) => (
                    <tr key={variant.id}>
                      <td className="px-4 py-3 font-medium text-ink">
                        {variant.product_name}
                        <div className="text-xs text-muted">{variant.sku}</div>
                      </td>
                      <td className="px-4 py-3 text-muted">{variant.size} / {variant.color}</td>
                      <td className={`px-4 py-3 text-right font-bold ${variant.stock_quantity === 0 ? 'text-danger' : 'text-ink'}`}>
                        {variant.stock_quantity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
