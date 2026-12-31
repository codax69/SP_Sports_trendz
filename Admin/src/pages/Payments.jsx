import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Button, EmptyState, ErrorAlert, Field, Pagination, Panel, controlClass } from '../components/ui'
import { useAdminData } from '../hooks/useAdminData'
import { formatDate, formatMoney } from '../utils/format'
import { PAYMENT_STATUSES, labelFor } from '../utils/options'

export default function Payments() {
  const [filters, setFilters] = useState({ search: '', status: '', page: 1 })
  const params = {
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.page > 1 ? { page: filters.page } : {}),
  }
  const { data, loading, error, reload } = useAdminData('/admin/payments/', params)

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
        <h1 className="font-heading text-3xl text-ink">Payments</h1>
        <p className="mt-1 text-sm text-muted">Read-only log of gateway and COD payment records.</p>
      </div>

      <Panel>
        <form onSubmit={handleFilterSubmit} className="mb-4 flex flex-wrap items-end gap-3">
          <Field label="Search" className="min-w-52 flex-1">
            <input
              value={filters.search}
              onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
              className={controlClass}
              placeholder="Order number or gateway ID"
            />
          </Field>
          <Field label="Status">
            <select
              value={filters.status}
              onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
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
          <Button type="submit" variant="secondary">
            Apply filters
          </Button>
        </form>

        <ErrorAlert onRetry={reload}>{error}</ErrorAlert>
        {loading && !data && <p className="py-4 text-sm text-muted">Loading payments...</p>}

        {data && !data.results.length ? (
          <EmptyState title="No payments found" description="Adjust your filters." />
        ) : (
          data && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-muted">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Order</th>
                      <th className="py-2 pr-3 font-medium">Customer</th>
                      <th className="py-2 pr-3 font-medium">Gateway order</th>
                      <th className="py-2 pr-3 font-medium">Payment ID</th>
                      <th className="py-2 pr-3 font-medium">Amount</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 font-medium">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.results.map((payment) => (
                      <tr key={payment.id} className="border-b border-line last:border-0">
                        <td className="py-2 pr-3">
                          <Link
                            to={`/orders/${payment.order_number}`}
                            className="font-medium text-primary underline underline-offset-2"
                          >
                            {payment.order_number}
                          </Link>
                        </td>
                        <td className="py-2 pr-3 text-muted">{payment.customer_email}</td>
                        <td className="py-2 pr-3 text-muted">
                          {payment.gateway_order_id || '—'}
                        </td>
                        <td className="py-2 pr-3 text-muted">
                          {payment.gateway_payment_id || '—'}
                        </td>
                        <td className="py-2 pr-3">{formatMoney(payment.amount)}</td>
                        <td className="py-2 pr-3 font-medium">
                          {labelFor(PAYMENT_STATUSES, payment.status)}
                        </td>
                        <td className="py-2 text-muted">{formatDate(payment.created_at)}</td>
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
