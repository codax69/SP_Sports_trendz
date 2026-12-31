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

export default function WebhookEvents() {
  const [filters, setFilters] = useState({ event_type: '', page: 1 })
  const params = {
    ...(filters.event_type ? { event_type: filters.event_type } : {}),
    ...(filters.page > 1 ? { page: filters.page } : {}),
  }
  const { data, loading, error, reload } = useAdminData('/admin/webhook-events/', params)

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
        <h1 className="font-heading text-3xl text-ink">Webhook events</h1>
        <p className="mt-1 text-sm text-muted">Processed payment gateway callbacks.</p>
      </div>

      <Panel>
        <form onSubmit={handleFilterSubmit} className="mb-4 flex flex-wrap items-end gap-3">
          <Field label="Event type" className="min-w-52 flex-1">
            <input
              value={filters.event_type}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, event_type: event.target.value }))
              }
              className={controlClass}
              placeholder="Filter by event type"
            />
          </Field>
          <Button type="submit" variant="secondary">
            Apply filter
          </Button>
        </form>

        <ErrorAlert onRetry={reload}>{error}</ErrorAlert>
        {loading && !data && <p className="py-4 text-sm text-muted">Loading webhook events...</p>}

        {data && !data.results.length ? (
          <EmptyState title="No webhook events found" description="Adjust your filter." />
        ) : (
          data && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-muted">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Event ID</th>
                      <th className="py-2 pr-3 font-medium">Type</th>
                      <th className="py-2 pr-3 font-medium">Processed</th>
                      <th className="py-2 font-medium">Payload</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.results.map((eventItem) => (
                      <tr key={eventItem.id} className="border-b border-line align-top last:border-0">
                        <td className="py-2 pr-3 font-medium">{eventItem.event_id}</td>
                        <td className="py-2 pr-3">{eventItem.event_type}</td>
                        <td className="py-2 pr-3 text-muted">
                          {formatDate(eventItem.processed_at)}
                        </td>
                        <td className="py-2">
                          <details>
                            <summary className="cursor-pointer font-medium text-primary">
                              View payload
                            </summary>
                            <pre className="mt-2 max-w-lg overflow-x-auto rounded-control bg-surface-muted p-3 text-xs text-ink">
                              {JSON.stringify(eventItem.payload, null, 2)}
                            </pre>
                          </details>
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
    </div>
  )
}
