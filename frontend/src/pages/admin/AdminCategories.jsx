import { useCallback, useEffect, useState } from 'react'

import { api, extractError } from '../../api/client'
import Loading from '../../components/Loading'
import { EmptyState, ErrorState } from '../../components/StateViews'
import { usePageTitle } from '../../hooks/usePageTitle'

export default function AdminCategories() {
  usePageTitle('Admin categories')
  const [categories, setCategories] = useState([])
  const [state, setState] = useState({ loading: true, error: null, busy: false, notice: null })
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ name: '', parent: '', is_active: true })

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }))
    try {
      const res = await api.get('/admin/categories/')
      setCategories(res.data.results || res.data)
      setState((prev) => ({ ...prev, loading: false, error: null }))
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: extractError(error) }))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setState((prev) => ({ ...prev, busy: true, error: null, notice: null }))
    try {
      const payload = {
        name: form.name.trim(),
        parent: form.parent ? Number(form.parent) : null,
        is_active: form.is_active,
      }
      if (editingId) {
        await api.patch(`/admin/categories/${editingId}/`, payload)
      } else {
        await api.post('/admin/categories/', payload)
      }
      setEditingId(null)
      setForm({ name: '', parent: '', is_active: true })
      await load()
      setState((prev) => ({ ...prev, busy: false, notice: editingId ? 'Category updated.' : 'Category created.' }))
    } catch (error) {
      setState((prev) => ({ ...prev, busy: false, error: extractError(error) }))
    }
  }

  const handleDelete = async (id) => {
    setState((prev) => ({ ...prev, busy: true, error: null, notice: null }))
    try {
      await api.delete(`/admin/categories/${id}/`)
      await load()
      setState((prev) => ({ ...prev, busy: false, notice: 'Category deleted.' }))
    } catch (error) {
      setState((prev) => ({ ...prev, busy: false, error: extractError(error) }))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-ink sm:text-3xl">Categories</h1>
        <p className="mt-1 text-sm text-muted">Organize store navigation and product groups.</p>
      </div>

      {state.error && <ErrorState message={state.error} onRetry={load} />}
      {state.notice && (
        <div className="border border-primary/30 bg-primary/5 p-3 text-sm font-medium text-ink" role="status">
          {state.notice}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-4 border border-ink/15 bg-surface-elevated p-4 sm:grid-cols-4 sm:items-end">
        <div>
          <label htmlFor="cat-name" className="block text-xs font-semibold text-ink">Name</label>
          <input
            id="cat-name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="mt-1 min-h-10 w-full border border-control-line px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="cat-parent" className="block text-xs font-semibold text-ink">Parent category</label>
          <select
            id="cat-parent"
            value={form.parent}
            onChange={(e) => setForm({ ...form, parent: e.target.value })}
            className="mt-1 min-h-10 w-full border border-control-line bg-surface-elevated px-3 py-2 text-sm"
          >
            <option value="">None (top level)</option>
            {categories.filter((c) => c.id !== editingId).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <label className="flex min-h-10 items-center gap-2 text-sm font-medium text-ink">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
          />
          Active
        </label>
        <div className="flex gap-2">
          <button type="submit" disabled={state.busy} className="min-h-10 bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">
            {editingId ? 'Update' : 'Add category'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => { setEditingId(null); setForm({ name: '', parent: '', is_active: true }) }}
              className="min-h-10 border border-ink/25 px-3 text-sm font-semibold"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {state.loading && <Loading variant="list" label="Loading categories..." />}
      {!state.loading && categories.length === 0 && (
        <EmptyState title="No categories yet" description="Add your first category above." />
      )}
      {!state.loading && categories.length > 0 && (
        <div className="overflow-x-auto border border-ink/15 bg-surface-elevated">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/15 bg-surface-muted font-accent text-xs uppercase tracking-[0.08em] text-muted">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Products</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td className="px-4 py-3 font-semibold text-ink">{cat.name}</td>
                  <td className="px-4 py-3 text-muted">{cat.slug}</td>
                  <td className="px-4 py-3">{cat.is_active ? 'Active' : 'Hidden'}</td>
                  <td className="px-4 py-3 text-right">{cat.product_count}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(cat.id)
                          setForm({ name: cat.name, parent: cat.parent || '', is_active: cat.is_active })
                        }}
                        className="text-xs font-semibold text-ink hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat.id)}
                        className="text-xs font-semibold text-danger hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
