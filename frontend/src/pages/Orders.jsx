import { useEffect, useState } from 'react'

import { Link } from 'react-router-dom'

import { api, extractError } from '../api/client'
import Loading from '../components/Loading'
import { EmptyState, ErrorState } from '../components/StateViews'
import { usePageTitle } from '../hooks/usePageTitle'
import { formatDate, formatPrice, readableStatus } from '../utils/format'

export default function Orders() {
  usePageTitle('Orders')
  const [orders, setOrders] = useState([])
  const [state, setState] = useState({ loading: true, error: null })

  useEffect(() => {
    let active = true
    api.get('/orders/')
      .then((res) => {
        if (active) {
          setOrders(res.data.results || res.data)
          setState({ loading: false, error: null })
        }
      })
      .catch((error) => {
        if (active) setState({ loading: false, error: extractError(error) })
      })
    return () => { active = false }
  }, [])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-gray-900">Your orders</h1>
      {state.loading && <Loading label="Loading orders..." />}
      {state.error && <ErrorState message={state.error} onRetry={() => window.location.reload()} />}
      {!state.loading && !state.error && (
        orders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            description="When you place an order, you can track it here."
            action={<Link to="/products" className="inline-block rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700">Shop now</Link>}
          />
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <Link key={order.id} to={`/orders/${order.order_number}`} className="block rounded-xl border border-gray-200 bg-white p-4 transition hover:border-red-300 hover:shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-gray-900">{order.order_number}</p>
                    <p className="text-xs text-gray-500">{formatDate(order.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-800">{readableStatus(order.order_status)}</span>
                    <span className="text-sm font-bold text-gray-900">{formatPrice(order.total_amount)}</span>
                  </div>
                </div>
                <p className="mt-2 text-xs text-gray-600">
                  {order.items.length} item(s) · {readableStatus(order.payment_method)} · {readableStatus(order.payment_status)}
                </p>
              </Link>
            ))}
          </div>
        )
      )}
    </div>
  )
}
