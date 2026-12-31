import { useState } from 'react'

import {
  Button,
  EmptyState,
  ErrorAlert,
  Field,
  Pagination,
  Panel,
  controlClass,
} from '../components/ui'
import { useAdminData } from '../hooks/useAdminData'
import { formatDate } from '../utils/format'

export default function AuditLog() {
  const [filters, setFilters] = useState({ search: '', model: '', page: 1 })
  const params = {
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.model ? { model: filters.model } : {}),
    ...(filters.page > 1 ? { page: filters.page } : {}),
  }
  const { data, loading, error, reload } = useAdminData('/admin/audit-log/', params)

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
        <h1 className="font-heading text-3xl text-ink">Audit log</h1>
        <p className="mt-1 text-sm text-muted">Record of staff changes across the store.</p>
      </div>

      <Panel>
        <form onSubmit={handleFilterSubmit} className="mb-4 flex flex-wrap items-end gap-3">
          <Field label="Search" className="min-w-52 flex-1">
            <input
              value={filters.search}
              onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
              className={controlClass}
              placeholder="Object or change message"
            />
          </Field>
          <Field label="Model">
            <input
              value={filters.model}
              onChange={(event) => setFilters((prev) => ({ ...prev, model: event.target.value }))}
              className={controlClass}
              placeholder="e.g. product, order"
            />
          </Field>
          <Button type="submit" variant="secondary">
            Apply filters
          </Button>
        </form>

        <ErrorAlert onRetry={reload}>{error}</ErrorAlert>
        {loading && !data && <p className="py-4 text-sm text-muted">Loading audit log...</p>}

        {data && !data.results.length ? (
          <EmptyState title="No audit entries found" description="Adjust your filters." />
        ) : (
          data && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-muted">
                    <tr>
                      <th className="py-2 pr-3 font-medium">When</th>
                      <th className="py-2 pr-3 font-medium">Staff</th>
                      <th className="py-2 pr-3 font-medium">Action</th>
                      <th className="py-2 pr-3 font-medium">Object</th>
                      <th className="py-2 font-medium">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.results.map((entry) => (
                      <tr key={entry.id} className="border-b border-line last:border-0">
                        <td className="py-2 pr-3 text-muted">{formatDate(entry.action_time)}</td>
                        <td className="py-2 pr-3">{entry.user_email || '—'}</td>
                        <td className="py-2 pr-3 font-medium">{entry.action}</td>
                        <td className="py-2 pr-3">
                          {entry.content_type} #{entry.object_id}
                          <div className="text-xs text-muted">{entry.object_repr}</div>
                        </td>
                        <td className="py-2">{entry.change_message || '—'}</td>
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
