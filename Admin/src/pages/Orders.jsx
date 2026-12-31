import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Button, EmptyState, ErrorAlert, Field, Pagination, Panel, controlClass } from '../components/ui'
import { useAdminData } from '../hooks/useAdminData'
import { formatDate, formatMoney } from '../utils/format'
import {
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  labelFor,
} from '../utils/options'

const linkClass = 'font-medium text-primary underline underline-offset-2'

export default function Orders() {
  const [filters, setFilters] = useState({
    search: '',
    order_status: '',
    payment_status: '',
    payment_method: '',
    page: 1,
  })

  const params = {
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.order_status ? { order_status: filters.order_status } : {}),
    ...(filters.payment_status ? { payment_status: filters.payment_status } : {}),
    ...(filters.payment_method ? { payment_method: filters.payment_method } : {}),
    ...(filters.page > 1 ? { page: filters.page } : {}),
  }
  const { data, loading, error, reload } = useAdminData('/admin/orders/', params)

  function handleFilterSubmit(event) {
    event.preventDefault()
    setFilters((prev) => ({ ...prev, page: 1 }))
  }

  function handlePageChange(search) {
    const next = new URLSearchParams(search)
    setFilters((prev) => ({ ...prev, page: Number(next.get('page')) || 1 }))
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl text-ink">Orders</h1>
        <p className="mt-1 text-sm text-muted">Review orders, payments and shipments.</p>
      </div>

      <Panel>
        <form onSubmit={handleFilterSubmit} className="mb-4 flex flex-wrap items-end gap-3">
          <Field label="Search" className="min-w-52 flex-1">
            <input
              value={filters.search}
              onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
              className={controlClass}
              placeholder="Order number, customer or tracking"
            />
          </Field>
          <Field label="Order status">
            <select
              value={filters.order_status}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, order_status: event.target.value }))
              }
              className={controlClass}
            >
              <option value="">All</option>
              {ORDER_STATUSES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Payment status">
            <select
              value={filters.payment_status}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, payment_status: event.target.value }))
              }
              className={controlClass}
            >
              <option value="">All</option>
              {PAYMENT_STATUSES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Method">
            <select
              value={filters.payment_method}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, payment_method: event.target.value }))
              }
              className={controlClass}
            >
              <option value="">All</option>
              {PAYMENT_METHODS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Button type="submit" variant="secondary">
            Apply filters
          </Button>
        </form>

        <ErrorAlert onRetry={reload}>{error}</ErrorAlert>
        {loading && !data && <p className="py-4 text-sm text-muted">Loading orders...</p>}

        {data && !data.results.length ? (
          <EmptyState
            title="No orders found"
            description="Adjust your filters to see other orders."
          />
        ) : (
          data && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-muted">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Order</th>
                      <th className="py-2 pr-3 font-medium">Customer</th>
                      <th className="py-2 pr-3 font-medium">Total</th>
                      <th className="py-2 pr-3 font-medium">Method</th>
                      <th className="py-2 pr-3 font-medium">Payment</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 pr-3 font-medium">Placed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.results.map((order) => (
                      <tr key={order.id} className="border-b border-line last:border-0">
                        <td className="py-2 pr-3">
                          <Link to={`/orders/${order.order_number}`} className={linkClass}>
                            {order.order_number}
                          </Link>
                        </td>
                        <td className="py-2 pr-3">
                          <div>{order.user_name || '—'}</div>
                          <div className="text-xs text-muted">{order.user_email}</div>
                        </td>
                        <td className="py-2 pr-3">{formatMoney(order.total_amount)}</td>
                        <td className="py-2 pr-3 text-muted">
                          {labelFor(PAYMENT_METHODS, order.payment_method)}
                        </td>
                        <td className="py-2 pr-3">
                          {labelFor(PAYMENT_STATUSES, order.payment_status)}
                        </td>
                        <td className="py-2 pr-3 font-medium">
                          {labelFor(ORDER_STATUSES, order.order_status)}
                        </td>
                        <td className="py-2 pr-3 text-muted">{formatDate(order.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4">
                <Pagination data={data} onChange={handlePageChange} />
              </div>
            </>
          )
        )}
      </Panel>
    </div>
  )
}
