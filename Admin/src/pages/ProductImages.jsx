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
import { safeHref } from '../utils/format'

const blankForm = { product: '', image_url: '', display_order: 0, is_primary: false }

function ImageForm({ initial, products, saving, error, onSubmit, onClose }) {
  const [form, setForm] = useState(() => ({
    ...blankForm,
    ...(initial || {}),
    product: initial?.product ? String(initial.product) : '',
  }))

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    onSubmit({
      product: Number(form.product),
      image_url: form.image_url.trim(),
      display_order: Number(form.display_order),
      is_primary: form.is_primary,
    })
  }

  return (
    <Modal title={initial ? 'Edit product image' : 'Add product image'} onClose={onClose}>
      <ErrorAlert>{error}</ErrorAlert>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <Field label="Product">
          <select
            required
            value={form.product}
            onChange={(event) => update('product', event.target.value)}
            className={controlClass}
          >
            <option value="">Select a product</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Image URL">
          <input
            type="url"
            required
            value={form.image_url}
            onChange={(event) => update('image_url', event.target.value)}
            className={controlClass}
            placeholder="https://..."
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Display order">
            <input
              type="number"
              min="0"
              value={form.display_order}
              onChange={(event) => update('display_order', event.target.value)}
              className={controlClass}
            />
          </Field>
          <label className="flex items-end gap-2 pb-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_primary}
              onChange={(event) => update('is_primary', event.target.checked)}
            />
            <span>Primary image</span>
          </label>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <Button type="submit" disabled={saving} aria-busy={saving}>
            {saving ? 'Saving...' : 'Save image'}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default function ProductImages() {
  const [filters, setFilters] = useState({ product: '', page: 1 })
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

  const params = {
    ...(filters.product ? { product: filters.product } : {}),
    ...(filters.page > 1 ? { page: filters.page } : {}),
  }
  const { data, loading, error, reload } = useAdminData('/admin/product-images/', params)
  const productsData = useAdminData('/admin/products/', { page_size: 50 })
  const products = productsData.data?.results || []

  async function saveImage(payload) {
    setSaving(true)
    setFormError('')
    try {
      if (editing) {
        await api.put(`/admin/product-images/${editing.id}/`, payload)
        setNotice('Product image updated.')
      } else {
        await api.post('/admin/product-images/', payload)
        setNotice('Product image added.')
      }
      setShowForm(false)
      setEditing(null)
      reload()
    } catch (err) {
      setFormError(extractError(err, 'Unable to save product image.'))
    } finally {
      setSaving(false)
    }
  }

  async function deleteImage(image) {
    if (!window.confirm('Delete this product image?')) return
    setActionError('')
    try {
      await api.delete(`/admin/product-images/${image.id}/`)
      setNotice('Product image deleted.')
      reload()
    } catch (err) {
      setActionError(extractError(err, 'Unable to delete product image.'))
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
          <h1 className="font-heading text-3xl text-ink">Product images</h1>
          <p className="mt-1 text-sm text-muted">Control gallery order and the primary image.</p>
        </div>
        <Button
          onClick={() => {
            setEditing(null)
            setFormError('')
            setShowForm(true)
          }}
        >
          Add image
        </Button>
      </div>

      <ErrorAlert>{actionError}</ErrorAlert>
      <SuccessNotice>{notice}</SuccessNotice>

      <Panel>
        <form onSubmit={handleFilterSubmit} className="mb-4 flex flex-wrap items-end gap-3">
          <Field label="Product">
            <select
              value={filters.product}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, product: event.target.value }))
              }
              className={controlClass}
            >
              <option value="">All products</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </Field>
          <Button type="submit" variant="secondary">
            Apply filter
          </Button>
        </form>

        <ErrorAlert onRetry={reload}>{error}</ErrorAlert>
        {loading && !data && <p className="py-4 text-sm text-muted">Loading images...</p>}

        {data && !data.results.length ? (
          <EmptyState
            title="No images found"
            description="Add an image to a product to show it in the gallery."
          />
        ) : (
          data && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-muted">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Preview</th>
                      <th className="py-2 pr-3 font-medium">Product ID</th>
                      <th className="py-2 pr-3 font-medium">URL</th>
                      <th className="py-2 pr-3 font-medium">Order</th>
                      <th className="py-2 pr-3 font-medium">Primary</th>
                      <th className="py-2 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.results.map((image) => (
                      <tr key={image.id} className="border-b border-line last:border-0">
                        <td className="py-2 pr-3">
                          <img
                            src={safeHref(image.image_url) || undefined}
                            alt=""
                            className="h-12 w-12 rounded-control object-cover"
                          />
                        </td>
                        <td className="py-2 pr-3">{image.product}</td>
                        <td className="max-w-64 truncate py-2 pr-3 text-muted">
                          {image.image_url}
                        </td>
                        <td className="py-2 pr-3">{image.display_order}</td>
                        <td className="py-2 pr-3">
                          <StatusText value={image.is_primary ? 'Yes' : 'No'} />
                        </td>
                        <td className="py-2 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="secondary"
                              onClick={() => {
                                setEditing(image)
                                setFormError('')
                                setShowForm(true)
                              }}
                            >
                              Edit
                            </Button>
                            <Button variant="danger" onClick={() => deleteImage(image)}>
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
        <ImageForm
          initial={editing}
          products={products}
          saving={saving}
          error={formError}
          onSubmit={saveImage}
          onClose={() => {
            setShowForm(false)
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}
