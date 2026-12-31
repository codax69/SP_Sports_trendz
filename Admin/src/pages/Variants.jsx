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
  SuccessNotice,
  controlClass,
} from '../components/ui'
import { useAdminData } from '../hooks/useAdminData'
import { formatMoney } from '../utils/format'

const blankForm = {
  product: '',
  size: '',
  color: '',
  sku: '',
  stock_quantity: 0,
  price_adjustment: 0,
}

function VariantForm({ initial, products, saving, error, onSubmit, onClose }) {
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
      size: form.size.trim(),
      color: form.color.trim(),
      sku: form.sku.trim(),
      stock_quantity: Number(form.stock_quantity),
      price_adjustment: form.price_adjustment === '' ? 0 : Number(form.price_adjustment),
    })
  }

  return (
    <Modal title={initial ? 'Edit variant' : 'Add variant'} onClose={onClose}>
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Size">
            <input
              required
              value={form.size}
              onChange={(event) => update('size', event.target.value)}
              className={controlClass}
            />
          </Field>
          <Field label="Color">
            <input
              required
              value={form.color}
              onChange={(event) => update('color', event.target.value)}
              className={controlClass}
            />
          </Field>
        </div>
        <Field label="SKU" hint="Leave blank to generate automatically.">
          <input
            value={form.sku}
            onChange={(event) => update('sku', event.target.value)}
            className={controlClass}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Stock quantity">
            <input
              type="number"
              min="0"
              required
              value={form.stock_quantity}
              onChange={(event) => update('stock_quantity', event.target.value)}
              className={controlClass}
            />
          </Field>
          <Field label="Price adjustment" hint="Added to the product's effective price.">
            <input
              type="number"
              step="0.01"
              value={form.price_adjustment}
              onChange={(event) => update('price_adjustment', event.target.value)}
              className={controlClass}
            />
          </Field>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <Button type="submit" disabled={saving} aria-busy={saving}>
            {saving ? 'Saving...' : 'Save variant'}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default function Variants() {
  const [filters, setFilters] = useState({ search: '', product: '', low_stock: '', page: 1 })
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

  const params = {
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.product ? { product: filters.product } : {}),
    ...(filters.low_stock ? { low_stock: filters.low_stock } : {}),
    ...(filters.page > 1 ? { page: filters.page } : {}),
  }
  const { data, loading, error, reload } = useAdminData('/admin/variants/', params)
  const productsData = useAdminData('/admin/products/', { page_size: 50 })
  const products = productsData.data?.results || []

  async function saveVariant(payload) {
    setSaving(true)
    setFormError('')
    try {
      if (editing) {
        await api.put(`/admin/variants/${editing.id}/`, payload)
        setNotice('Variant updated.')
      } else {
        await api.post('/admin/variants/', payload)
        setNotice('Variant created.')
      }
      setShowForm(false)
      setEditing(null)
      reload()
    } catch (err) {
      setFormError(extractError(err, 'Unable to save variant.'))
    } finally {
      setSaving(false)
    }
  }

  async function deleteVariant(variant) {
    if (!window.confirm(`Delete variant ${variant.sku}?`)) return
    setActionError('')
    try {
      await api.delete(`/admin/variants/${variant.id}/`)
      setNotice('Variant deleted.')
      reload()
    } catch (err) {
      setActionError(extractError(err, 'Unable to delete variant.'))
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
          <h1 className="font-heading text-3xl text-ink">Variants</h1>
          <p className="mt-1 text-sm text-muted">Manage sizes, colors, SKUs and stock levels.</p>
        </div>
        <Button
          onClick={() => {
            setEditing(null)
            setFormError('')
            setShowForm(true)
          }}
        >
          Add variant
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
              placeholder="SKU, product, size or color"
            />
          </Field>
          <Field label="Product">
            <select
              value={filters.product}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, product: event.target.value }))
              }
              className={controlClass}
            >
              <option value="">All</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Stock">
            <select
              value={filters.low_stock}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, low_stock: event.target.value }))
              }
              className={controlClass}
            >
              <option value="">All</option>
              <option value="true">5 or fewer</option>
            </select>
          </Field>
          <Button type="submit" variant="secondary">
            Apply filters
          </Button>
        </form>

        <ErrorAlert onRetry={reload}>{error}</ErrorAlert>
        {loading && !data && <p className="py-4 text-sm text-muted">Loading variants...</p>}

        {data && !data.results.length ? (
          <EmptyState
            title="No variants found"
            description="Adjust your filters or add a new variant."
          />
        ) : (
          data && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-muted">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Product</th>
                      <th className="py-2 pr-3 font-medium">Size / Color</th>
                      <th className="py-2 pr-3 font-medium">SKU</th>
                      <th className="py-2 pr-3 font-medium">Stock</th>
                      <th className="py-2 pr-3 font-medium">Adjustment</th>
                      <th className="py-2 pr-3 font-medium">Price</th>
                      <th className="py-2 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.results.map((variant) => (
                      <tr key={variant.id} className="border-b border-line last:border-0">
                        <td className="py-2 pr-3 font-medium">{variant.product_name}</td>
                        <td className="py-2 pr-3">
                          {variant.size} / {variant.color}
                        </td>
                        <td className="py-2 pr-3 text-muted">{variant.sku}</td>
                        <td className={`py-2 pr-3 ${variant.stock_quantity <= 5 ? 'font-bold text-danger' : ''}`}>
                          {variant.stock_quantity}
                        </td>
                        <td className="py-2 pr-3 text-muted">
                          {formatMoney(variant.price_adjustment)}
                        </td>
                        <td className="py-2 pr-3">{formatMoney(variant.price)}</td>
                        <td className="py-2 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="secondary"
                              onClick={() => {
                                setEditing(variant)
                                setFormError('')
                                setShowForm(true)
                              }}
                            >
                              Edit
                            </Button>
                            <Button variant="danger" onClick={() => deleteVariant(variant)}>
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
        <VariantForm
          initial={editing}
          products={products}
          saving={saving}
          error={formError}
          onSubmit={saveVariant}
          onClose={() => {
            setShowForm(false)
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}
