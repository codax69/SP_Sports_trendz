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
import { formatMoney } from '../utils/format'

const blankForm = {
  name: '',
  slug: '',
  category: '',
  description: '',
  base_price: '',
  discount_price: '',
  status: 'active',
  is_featured: false,
}

function ProductForm({ initial, categories, saving, error, onSubmit, onClose }) {
  const [form, setForm] = useState(() => ({
    ...blankForm,
    ...(initial || {}),
    category: initial?.category ? String(initial.category) : '',
    base_price: initial?.base_price ?? '',
    discount_price: initial?.discount_price ?? '',
  }))

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    onSubmit({
      name: form.name.trim(),
      slug: form.slug.trim(),
      category: Number(form.category),
      description: form.description.trim(),
      base_price: form.base_price,
      discount_price: form.discount_price === '' ? null : form.discount_price,
      status: form.status,
      is_featured: form.is_featured,
    })
  }

  return (
    <Modal title={initial ? 'Edit product' : 'Add product'} onClose={onClose}>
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
          <Field label="Category">
            <select
              required
              value={form.category}
              onChange={(event) => update('category', event.target.value)}
              className={controlClass}
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select
              value={form.status}
              onChange={(event) => update('status', event.target.value)}
              className={controlClass}
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Base price">
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={form.base_price}
              onChange={(event) => update('base_price', event.target.value)}
              className={controlClass}
            />
          </Field>
          <Field label="Discount price" hint="Optional, must not exceed base price.">
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.discount_price}
              onChange={(event) => update('discount_price', event.target.value)}
              className={controlClass}
            />
          </Field>
        </div>
        <Field label="Description">
          <textarea
            rows={4}
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            className={controlClass}
          />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_featured}
            onChange={(event) => update('is_featured', event.target.checked)}
          />
          <span>Featured product</span>
        </label>
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <Button type="submit" disabled={saving} aria-busy={saving}>
            {saving ? 'Saving...' : 'Save product'}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default function Products() {
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    status: '',
    featured: '',
    page: 1,
  })
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

  const params = {
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.category ? { category: filters.category } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.featured ? { featured: filters.featured } : {}),
    ...(filters.page > 1 ? { page: filters.page } : {}),
  }
  const { data, loading, error, reload } = useAdminData('/admin/products/', params)
  const categoriesData = useAdminData('/admin/categories/', { page_size: 50 })
  const categories = categoriesData.data?.results || []

  async function saveProduct(payload) {
    setSaving(true)
    setFormError('')
    try {
      if (editing) {
        await api.put(`/admin/products/${editing.id}/`, payload)
        setNotice('Product updated.')
      } else {
        await api.post('/admin/products/', payload)
        setNotice('Product created.')
      }
      setShowForm(false)
      setEditing(null)
      reload()
    } catch (err) {
      setFormError(extractError(err, 'Unable to save product.'))
    } finally {
      setSaving(false)
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete "${product.name}"?`)) return
    setActionError('')
    try {
      await api.delete(`/admin/products/${product.id}/`)
      setNotice('Product deleted.')
      reload()
    } catch (err) {
      setActionError(extractError(err, 'Unable to delete product.'))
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
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl text-ink">Products</h1>
          <p className="mt-1 text-sm text-muted">Manage catalog items, pricing and visibility.</p>
        </div>
        <Button
          onClick={() => {
            setEditing(null)
            setFormError('')
            setShowForm(true)
          }}
        >
          Add product
        </Button>
      </div>

      <ErrorAlert>{actionError}</ErrorAlert>
      <SuccessNotice>{notice}</SuccessNotice>

      <Panel>
        <form onSubmit={handleFilterSubmit} className="mb-4 flex flex-wrap items-end gap-3">
          <Field label="Search" className="min-w-48 flex-1">
            <input
              value={filters.search}
              onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
              className={controlClass}
              placeholder="Name or slug"
            />
          </Field>
          <Field label="Category">
            <select
              value={filters.category}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, category: event.target.value }))
              }
              className={controlClass}
            >
              <option value="">All</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select
              value={filters.status}
              onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
              className={controlClass}
            >
              <option value="">All</option>
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </Field>
          <Field label="Featured">
            <select
              value={filters.featured}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, featured: event.target.value }))
              }
              className={controlClass}
            >
              <option value="">All</option>
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
          </Field>
          <Button type="submit" variant="secondary">
            Apply filters
          </Button>
        </form>

        <ErrorAlert onRetry={reload}>{error}</ErrorAlert>
        {loading && !data && <p className="py-4 text-sm text-muted">Loading products...</p>}

        {data && !data.results.length ? (
          <EmptyState
            title="No products found"
            description="Adjust your filters or add a new product."
          />
        ) : (
          data && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-muted">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Product</th>
                      <th className="py-2 pr-3 font-medium">Category</th>
                      <th className="py-2 pr-3 font-medium">Price</th>
                      <th className="py-2 pr-3 font-medium">Variants</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 pr-3 font-medium">Featured</th>
                      <th className="py-2 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.results.map((product) => (
                      <tr key={product.id} className="border-b border-line last:border-0">
                        <td className="py-2 pr-3">
                          <div className="font-medium">{product.name}</div>
                          <div className="text-xs text-muted">{product.slug}</div>
                        </td>
                        <td className="py-2 pr-3 text-muted">{product.category_name}</td>
                        <td className="py-2 pr-3">{formatMoney(product.price)}</td>
                        <td className="py-2 pr-3">{product.variants?.length || 0}</td>
                        <td className="py-2 pr-3">
                          <StatusText value={product.status} />
                        </td>
                        <td className="py-2 pr-3">
                          <StatusText value={product.is_featured ? 'Yes' : 'No'} />
                        </td>
                        <td className="py-2 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="secondary"
                              onClick={() => {
                                setEditing(product)
                                setFormError('')
                                setShowForm(true)
                              }}
                            >
                              Edit
                            </Button>
                            <Button variant="danger" onClick={() => deleteProduct(product)}>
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
        <ProductForm
          initial={editing}
          categories={categories}
          saving={saving}
          error={formError}
          onSubmit={saveProduct}
          onClose={() => {
            setShowForm(false)
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}
