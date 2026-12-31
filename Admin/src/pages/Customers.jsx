import { useState } from 'react'
import { Link } from 'react-router-dom'

import { api, extractError } from '../api/client'
import Loading from '../components/Loading'
import {
  Button,
  EmptyState,
  ErrorAlert,
  Field,
  Modal,
  Pagination,
  Panel,
  StatusText,
  controlClass,
} from '../components/ui'
import { useAdminData } from '../hooks/useAdminData'
import { formatDate, formatMoney } from '../utils/format'
import { ORDER_STATUSES, labelFor } from '../utils/options'

export default function Customers() {
  const [filters, setFilters] = useState({ search: '', is_active: '', page: 1 })
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')

  const params = {
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.is_active ? { is_active: filters.is_active } : {}),
    ...(filters.page > 1 ? { page: filters.page } : {}),
  }
  const { data, loading, error, reload } = useAdminData('/admin/customers/', params)

  async function openCustomer(id) {
    setSelectedId(id)
    setDetail(null)
    setDetailError('')
    setDetailLoading(true)
    try {
      const response = await api.get(`/admin/customers/${id}/`)
      setDetail(response.data)
    } catch (err) {
      setDetailError(extractError(err, 'Unable to load customer details.'))
    } finally {
      setDetailLoading(false)
    }
  }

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
        <h1 className="font-heading text-3xl text-ink">Customers</h1>
        <p className="mt-1 text-sm text-muted">View accounts, addresses and order history.</p>
      </div>

      <Panel>
        <form onSubmit={handleFilterSubmit} className="mb-4 flex flex-wrap items-end gap-3">
          <Field label="Search" className="min-w-52 flex-1">
            <input
              value={filters.search}
              onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
              className={controlClass}
              placeholder="Name, email or phone"
            />
          </Field>
          <Field label="Account">
            <select
              value={filters.is_active}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, is_active: event.target.value }))
              }
              className={controlClass}
            >
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </Field>
          <Button type="submit" variant="secondary">
            Apply filters
          </Button>
        </form>

        <ErrorAlert onRetry={reload}>{error}</ErrorAlert>
        {loading && !data && <p className="py-4 text-sm text-muted">Loading customers...</p>}

        {data && !data.results.length ? (
          <EmptyState
            title="No customers found"
            description="Adjust your filters to see other accounts."
          />
        ) : (
          data && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-muted">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Customer</th>
                      <th className="py-2 pr-3 font-medium">Phone</th>
                      <th className="py-2 pr-3 font-medium">Orders</th>
                      <th className="py-2 pr-3 font-medium">Paid total</th>
                      <th className="py-2 pr-3 font-medium">Addresses</th>
                      <th className="py-2 pr-3 font-medium">Joined</th>
                      <th className="py-2 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.results.map((customer) => (
                      <tr key={customer.id} className="border-b border-line last:border-0">
                        <td className="py-2 pr-3">
                          <div className="font-medium">{customer.full_name || '—'}</div>
                          <div className="text-xs text-muted">{customer.email}</div>
                        </td>
                        <td className="py-2 pr-3 text-muted">{customer.phone || '—'}</td>
                        <td className="py-2 pr-3">{customer.order_count}</td>
                        <td className="py-2 pr-3">{formatMoney(customer.total_spent)}</td>
                        <td className="py-2 pr-3">{customer.address_count}</td>
                        <td className="py-2 pr-3 text-muted">{formatDate(customer.date_joined)}</td>
                        <td className="py-2 text-right">
                          <Button variant="secondary" onClick={() => openCustomer(customer.id)}>
                            View details
                          </Button>
                        </td>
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

      {selectedId && (
        <Modal title="Customer details" onClose={() => setSelectedId(null)}>
          {detailLoading && <Loading label="Loading customer..." />}
          <ErrorAlert>{detailError}</ErrorAlert>
          {detail && (
            <div className="space-y-6">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted">Name</dt>
                  <dd className="font-medium">{detail.full_name || '—'}</dd>
                </div>
                <div>
                  <dt className="text-muted">Email</dt>
                  <dd>{detail.email}</dd>
                </div>
                <div>
                  <dt className="text-muted">Phone</dt>
                  <dd>{detail.phone || '—'}</dd>
                </div>
                <div>
                  <dt className="text-muted">Account</dt>
                  <dd>
                    <StatusText value={detail.is_active ? 'Active' : 'Inactive'} />
                  </dd>
                </div>
              </dl>

              <div>
                <h3 className="font-heading text-lg text-ink">Addresses</h3>
                {detail.addresses?.length ? (
                  <div className="mt-2 space-y-2 text-sm">
                    {detail.addresses.map((address) => (
                      <div key={address.id} className="rounded-control border border-line p-3">
                        <div className="font-medium">
                          {address.name} {address.is_default ? '(default)' : ''}
                        </div>
                        <div className="text-muted">
                          {address.phone} · {address.address}, {address.city}, {address.state}{' '}
                          {address.pincode}, {address.country}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted">No saved addresses.</p>
                )}
              </div>

              <div>
                <h3 className="font-heading text-lg text-ink">Recent orders</h3>
                {detail.recent_orders?.length ? (
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-line text-muted">
                        <tr>
                          <th className="py-2 pr-3 font-medium">Order</th>
                          <th className="py-2 pr-3 font-medium">Status</th>
                          <th className="py-2 font-medium">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detail.recent_orders.map((order) => (
                          <tr key={order.id} className="border-b border-line last:border-0">
                            <td className="py-2 pr-3">
                              <Link
                                to={`/orders/${order.order_number}`}
                                onClick={() => setSelectedId(null)}
                                className="font-medium text-primary underline underline-offset-2"
                              >
                                {order.order_number}
                              </Link>
                            </td>
                            <td className="py-2 pr-3">
                              {labelFor(ORDER_STATUSES, order.order_status)}
                            </td>
                            <td className="py-2">{formatMoney(order.total_amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted">No orders yet.</p>
                )}
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}
