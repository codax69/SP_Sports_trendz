import { useCallback, useEffect, useState } from 'react'

import { api, extractError } from '../../api/client'
import Loading from '../../components/Loading'
import { EmptyState, ErrorState } from '../../components/StateViews'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate, formatPrice } from '../../utils/format'

export default function AdminCustomers() {
  usePageTitle('Admin customers')
  const [customers, setCustomers] = useState([])
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')
  const [state, setState] = useState({ loading: true, error: null })

  const load = useCallback(async (query = '') => {
    setState({ loading: true, error: null })
    try {
      const res = await api.get('/admin/customers/', { params: query ? { search: query } : {} })
      setCustomers(res.data.results || res.data)
      setState({ loading: false, error: null })
    } catch (error) {
      setState({ loading: false, error: extractError(error) })
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const inspectCustomer = async (id) => {
    try {
      const res = await api.get(`/admin/customers/${id}/`)
      setSelected(res.data)
    } catch (error) {
      setState((prev) => ({ ...prev, error: extractError(error) }))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-ink sm:text-3xl">Customers</h1>
        <p className="mt-1 text-sm text-muted">View registered buyers, addresses, and spend history.</p>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); load(search) }}
        className="flex gap-2 border border-ink/15 bg-surface-elevated p-4"
      >
        <input
          type="search"
          aria-label="Search customers"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, or phone"
          className="min-h-10 flex-1 border border-control-line bg-surface-elevated px-3 py-2 text-sm"
        />
        <button type="submit" className="min-h-10 bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">
          Search
        </button>
      </form>

      {state.error && <ErrorState message={state.error} onRetry={() => load(search)} />}
      {state.loading && <Loading variant="list" label="Loading customers..." />}

      {!state.loading && customers.length === 0 && (
        <EmptyState title="No customers found" description="Try another search query." />
      )}

      {!state.loading && customers.length > 0 && (
        <div className="overflow-x-auto border border-ink/15 bg-surface-elevated">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/15 bg-surface-muted font-accent text-xs uppercase tracking-[0.08em] text-muted">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Total spent</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-ink">{customer.full_name}</div>
                    <div className="text-xs text-muted">{customer.email}</div>
                  </td>
                  <td className="px-4 py-3 text-muted">{customer.phone || '-'}</td>
                  <td className="px-4 py-3 text-right">{customer.order_count}</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatPrice(customer.total_spent || 0)}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => inspectCustomer(customer.id)} className="text-xs font-semibold text-primary hover:underline">
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <section className="space-y-4 border border-ink/20 bg-surface-elevated p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-semibold text-ink">{selected.full_name}</h2>
            <button type="button" onClick={() => setSelected(null)} className="text-xs font-semibold text-muted hover:text-ink">
              Close
            </button>
          </div>
          <p className="text-xs text-muted">
            {selected.email} · Joined {formatDate(selected.date_joined)}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Addresses</h3>
              <ul className="mt-2 space-y-2 text-xs text-ink">
                {selected.addresses.length === 0 ? (
                  <li className="text-muted">No saved addresses.</li>
                ) : selected.addresses.map((addr) => (
                  <li key={addr.id} className="border border-ink/10 p-2">
                    <div className="font-semibold">{addr.name} {addr.is_default ? '(Default)' : ''}</div>
                    <div>{addr.address}, {addr.city}, {addr.state} {addr.pincode}</div>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Recent orders</h3>
              <ul className="mt-2 space-y-2 text-xs text-ink">
                {selected.recent_orders.length === 0 ? (
                  <li className="text-muted">No orders placed.</li>
                ) : selected.recent_orders.map((order) => (
                  <li key={order.id} className="flex justify-between border border-ink/10 p-2">
                    <span>{order.order_number}</span>
                    <span className="font-semibold">{formatPrice(order.total_amount)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
