import { useCallback, useEffect, useState } from 'react'

import { api, extractError } from '../../api/client'
import Loading from '../../components/Loading'
import { EmptyState, ErrorState } from '../../components/StateViews'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate } from '../../utils/format'

export default function AdminAuditLog() {
  usePageTitle('Admin audit log')
  const [entries, setEntries] = useState([])
  const [search, setSearch] = useState('')
  const [state, setState] = useState({ loading: true, error: null })

  const load = useCallback((query = '') => {
    setState({ loading: true, error: null })
    api.get('/admin/audit-log/', { params: query ? { search: query } : {} })
      .then((res) => {
        setEntries(res.data.results || res.data)
        setState({ loading: false, error: null })
      })
      .catch((error) => {
        setState({ loading: false, error: extractError(error) })
      })
  }, [])

  useEffect(() => {
    let active = true
    api.get('/admin/audit-log/')
      .then((res) => {
        if (!active) return
        setEntries(res.data.results || res.data)
        setState({ loading: false, error: null })
      })
      .catch((error) => {
        if (active) setState({ loading: false, error: extractError(error) })
      })
    return () => { active = false }
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-ink sm:text-3xl">Audit log</h1>
        <p className="mt-1 text-sm text-muted">Recent admin actions across catalog and orders.</p>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); load(search) }}
        className="flex gap-2 border border-ink/15 bg-surface-elevated p-4"
      >
        <input
          type="search"
          aria-label="Search audit log"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search object or message"
          className="min-h-10 flex-1 border border-control-line bg-surface-elevated px-3 py-2 text-sm"
        />
        <button type="submit" className="min-h-10 bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">
          Search
        </button>
      </form>

      {state.error && <ErrorState message={state.error} onRetry={() => load(search)} />}
      {state.loading && <Loading variant="list" label="Loading audit log..." />}

      {!state.loading && entries.length === 0 && (
        <EmptyState title="No audit entries" description="Admin actions will be recorded here." />
      )}

      {!state.loading && entries.length > 0 && (
        <div className="overflow-x-auto border border-ink/15 bg-surface-elevated">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/15 bg-surface-muted font-accent text-xs uppercase tracking-[0.08em] text-muted">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Object</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="px-4 py-3 text-xs text-muted">{formatDate(entry.action_time)}</td>
                  <td className="px-4 py-3 text-ink">{entry.user_email}</td>
                  <td className="px-4 py-3">{entry.action}</td>
                  <td className="px-4 py-3 font-medium text-ink">
                    {entry.object_repr}
                    <div className="text-xs text-muted">{entry.content_type}</div>
                  </td>
                  <td className="px-4 py-3 text-muted">{entry.change_message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
