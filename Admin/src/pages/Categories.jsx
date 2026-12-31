import { useState } from 'react'

import { api, extractError } from '../api/client'
import {
  Button,
  EmptyState,
  ErrorAlert,
  Field,
  Modal,
  Pagination,
  Panel,
  StatusText,
  SuccessNotice,
  controlClass,
} from '../components/ui'
import { useAdminData } from '../hooks/useAdminData'
import { formatDate } from '../utils/format'

const blankForm = { name: '', slug: '', parent: '', image: '', is_active: true }

function CategoryForm({ initial, categories, saving, error, onSubmit, onClose }) {
  const [form, setForm] = useState(() => ({
    ...blankForm,
    ...(initial || {}),
    parent: initial?.parent ? String(initial.parent) : '',
  }))

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    onSubmit({
      name: form.name.trim(),
      slug: form.slug.trim(),
      parent: form.parent ? Number(form.parent) : null,
      image: form.image.trim(),
      is_active: form.is_active,
    })
  }

  return (
    <Modal title={initial ? 'Edit category' : 'Add category'} onClose={onClose}>
      <ErrorAlert>{error}</ErrorAlert>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <input
              required
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              className={controlClass}
            />
          </Field>
          <Field label="Slug" hint="Leave blank to generate automatically.">
            <input
              value={form.slug}
              onChange={(event) => update('slug', event.target.value)}
              className={controlClass}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Parent category">
            <select
              value={form.parent}
              onChange={(event) => update('parent', event.target.value)}
              className={controlClass}
            >
              <option value="">None</option>
              {categories
                .filter((category) => category.id !== initial?.id)
                .map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Image URL">
            <input
              type="url"
              value={form.image}
              onChange={(event) => update('image', event.target.value)}
              className={controlClass}
              placeholder="https://..."
            />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(event) => update('is_active', event.target.checked)}
          />
          <span>Active</span>
        </label>
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <Button type="submit" disabled={saving} aria-busy={saving}>
            {saving ? 'Saving...' : 'Save category'}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default function Categories() {
  const [filters, setFilters] = useState({ search: '', is_active: '', page: 1 })
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

  const params = {
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.is_active ? { is_active: filters.is_active } : {}),
    ...(filters.page > 1 ? { page: filters.page } : {}),
  }
  const { data, loading, error, reload } = useAdminData('/admin/categories/', params)

  async function saveCategory(payload) {
    setSaving(true)
    setFormError('')
    try {
      if (editing) {
        await api.put(`/admin/categories/${editing.id}/`, payload)
        setNotice('Category updated.')
      } else {
        await api.post('/admin/categories/', payload)
        setNotice('Category created.')
      }
      setShowForm(false)
      setEditing(null)
      reload()
    } catch (err) {
      setFormError(extractError(err, 'Unable to save category.'))
    } finally {
      setSaving(false)
    }
  }

  async function deleteCategory(category) {
    if (!window.confirm(`Delete "${category.name}"?`)) return
    setActionError('')
    try {
      await api.delete(`/admin/categories/${category.id}/`)
      setNotice('Category deleted.')
      reload()
    } catch (err) {
      setActionError(extractError(err, 'Unable to delete category.'))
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

  const allCategories = data?.results || []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl text-ink">Categories</h1>
          <p className="mt-1 text-sm text-muted">Organize the catalog hierarchy.</p>
        </div>
        <Button
          onClick={() => {
            setEditing(null)
            setFormError('')
            setShowForm(true)
          }}
        >
          Add category
        </Button>
      </div>

      <ErrorAlert>{actionError}</ErrorAlert>
      <SuccessNotice>{notice}</SuccessNotice>

      <Panel>
        <form onSubmit={handleFilterSubmit} className="mb-4 flex flex-wrap items-end gap-3">
          <Field label="Search" className="min-w-52 flex-1">
            <input
              value={filters.search}
              onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
              className={controlClass}
              placeholder="Name or slug"
            />
          </Field>
          <Field label="Status">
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
        {loading && !data && <p className="py-4 text-sm text-muted">Loading categories...</p>}

        {data && !data.results.length ? (
          <EmptyState
            title="No categories found"
            description="Adjust your filters or add a new category."
          />
        ) : (
          data && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-muted">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Name</th>
                      <th className="py-2 pr-3 font-medium">Slug</th>
                      <th className="py-2 pr-3 font-medium">Parent</th>
                      <th className="py-2 pr-3 font-medium">Products</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 pr-3 font-medium">Created</th>
                      <th className="py-2 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.results.map((category) => (
                      <tr key={category.id} className="border-b border-line last:border-0">
                        <td className="py-2 pr-3 font-medium">{category.name}</td>
                        <td className="py-2 pr-3 text-muted">{category.slug}</td>
                        <td className="py-2 pr-3 text-muted">
                          {allCategories.find((item) => item.id === category.parent)?.name || '—'}
                        </td>
                        <td className="py-2 pr-3">{category.product_count}</td>
                        <td className="py-2 pr-3">
                          <StatusText value={category.is_active ? 'Active' : 'Inactive'} />
                        </td>
                        <td className="py-2 pr-3 text-muted">{formatDate(category.created_at)}</td>
                        <td className="py-2 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="secondary"
                              onClick={() => {
                                setEditing(category)
                                setFormError('')
                                setShowForm(true)
                              }}
                            >
                              Edit
                            </Button>
                            <Button variant="danger" onClick={() => deleteCategory(category)}>
                              Delete
                            </Button>
                          </div>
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

      {showForm && (
        <CategoryForm
          initial={editing}
          categories={allCategories}
          saving={saving}
          error={formError}
          onSubmit={saveCategory}
          onClose={() => {
            setShowForm(false)
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}
