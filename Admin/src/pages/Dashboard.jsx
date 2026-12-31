import { Link } from 'react-router-dom'

import Loading from '../components/Loading'
import { ErrorAlert, Panel, StatusText } from '../components/ui'
import { useAdminData } from '../hooks/useAdminData'
import { formatDate, formatMoney } from '../utils/format'

const linkClass = 'font-medium text-primary underline underline-offset-2'

export default function Dashboard() {
  const { data, loading, error, reload } = useAdminData('/admin/dashboard/')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl text-ink">Dashboard</h1>
        <p className="mt-1 text-sm text-muted">Store activity and items that need attention.</p>
      </div>

      <ErrorAlert onRetry={reload}>{error}</ErrorAlert>
      {loading && !data && <Loading label="Loading dashboard..." />}

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Panel>
              <p className="text-sm text-muted">Paid revenue</p>
              <p className="mt-1 font-heading text-2xl text-ink">
                {formatMoney(data.paid_revenue)}
              </p>
              <p className="mt-2 text-xs text-muted">Today: {formatMoney(data.today_revenue)}</p>
            </Panel>
            <Panel>
              <p className="text-sm text-muted">Pending COD</p>
              <p className="mt-1 font-heading text-2xl text-ink">
                {formatMoney(data.pending_cod_total)}
              </p>
              <p className="mt-2 text-xs text-muted">{data.cod_pending_count} confirmed orders</p>
            </Panel>
            <Panel>
              <p className="text-sm text-muted">Orders</p>
              <p className="mt-1 font-heading text-2xl text-ink">{data.order_count}</p>
              <p className="mt-2 text-xs text-muted">{data.today_orders} placed today</p>
            </Panel>
            <Panel>
              <p className="text-sm text-muted">Needs review</p>
              <p className="mt-1 font-heading text-2xl text-ink">
                {data.low_stock_count} low stock
              </p>
              <p className="mt-2 text-xs text-muted">
                {data.refund_required_count} refunds · {data.pending_payment_count} unpaid
              </p>
            </Panel>
          </div>

          <Panel>
            <h2 className="font-heading text-xl text-ink">Orders by status</h2>
            <dl className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(data.orders_by_status || {}).map(([status, count]) => (
                <div key={status} className="flex items-baseline justify-between border-b border-line py-1">
                  <dt className="text-sm text-muted">
                    <StatusText value={status} />
                  </dt>
                  <dd className="font-heading text-base text-ink">{count}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-muted">
              {data.customer_count} customers · {data.product_count} products
            </p>
          </Panel>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="font-heading text-xl text-ink">Recent orders</h2>
                <Link to="/orders" className={linkClass}>
                  All orders
                </Link>
              </div>
              {data.recent_orders?.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-line text-muted">
                      <tr>
                        <th className="py-2 pr-3 font-medium">Order</th>
                        <th className="py-2 pr-3 font-medium">Status</th>
                        <th className="py-2 pr-3 font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recent_orders.map((order) => (
                        <tr key={order.id} className="border-b border-line last:border-0">
                          <td className="py-2 pr-3">
                            <Link to={`/orders/${order.order_number}`} className={linkClass}>
                              {order.order_number}
                            </Link>
                            <div className="text-xs text-muted">{formatDate(order.created_at)}</div>
                          </td>
                          <td className="py-2 pr-3">
                            <StatusText value={order.order_status} />
                          </td>
                          <td className="py-2 pr-3">{formatMoney(order.total_amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-muted">No orders have been placed yet.</p>
              )}
            </Panel>

            <Panel>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="font-heading text-xl text-ink">Low stock variants</h2>
                <Link to="/variants?low_stock=true" className={linkClass}>
                  Manage stock
                </Link>
              </div>
              {data.low_stock_variants?.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-line text-muted">
                      <tr>
                        <th className="py-2 pr-3 font-medium">Product</th>
                        <th className="py-2 pr-3 font-medium">Variant</th>
                        <th className="py-2 pr-3 font-medium">Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.low_stock_variants.map((variant) => (
                        <tr key={variant.id} className="border-b border-line last:border-0">
                          <td className="py-2 pr-3">{variant.product_name}</td>
                          <td className="py-2 pr-3 text-muted">
                            {variant.size} / {variant.color}
                          </td>
                          <td className="py-2 pr-3 font-medium">{variant.stock_quantity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-muted">All variants have more than 5 units in stock.</p>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  )
}
