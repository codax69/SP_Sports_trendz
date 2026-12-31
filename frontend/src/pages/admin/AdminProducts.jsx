import { useCallback, useEffect, useState } from 'react'

import { api, extractError } from '../../api/client'
import Loading from '../../components/Loading'
import { EmptyState, ErrorState } from '../../components/StateViews'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatPrice, readableStatus } from '../../utils/format'

const emptyProduct = {
  name: '',
  category: '',
  base_price: '',
  discount_price: '',
  description: '',
  status: 'active',
  is_featured: false,
}

export default function AdminProducts() {
  usePageTitle('Admin products')
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [state, setState] = useState({ loading: true, error: null, busy: false, notice: null })
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyProduct)
  const [variantProduct, setVariantProduct] = useState(null)
  const [variantForm, setVariantForm] = useState({ size: 'M', color: 'Black', stock_quantity: 10, price_adjustment: '0.00' })
  const [imageUrl, setImageUrl] = useState('')

  const load = useCallback(async (query = '') => {
    setState((prev) => ({ ...prev, loading: true, error: null }))
    try {
      const [prodRes, catRes] = await Promise.all([
        api.get('/admin/products/', { params: query ? { search: query } : {} }),
        api.get('/admin/categories/'),
      ])
      setProducts(prodRes.data.results || prodRes.data)
      setCategories(catRes.data.results || catRes.data)
      setState((prev) => ({ ...prev, loading: false, error: null }))
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: extractError(error) }))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setEditingId(null)
    setForm({ ...emptyProduct, category: categories[0]?.id || '' })
    setShowForm(true)
  }

  const openEdit = (product) => {
    setEditingId(product.id)
    setForm({
      name: product.name,
      category: product.category,
      base_price: product.base_price,
      discount_price: product.discount_price || '',
      description: product.description || '',
      status: product.status,
      is_featured: product.is_featured,
    })
    setShowForm(true)
  }

  const saveProduct = async (event) => {
    event.preventDefault()
    setState((prev) => ({ ...prev, busy: true, error: null, notice: null }))
    try {
      const payload = {
        ...form,
        category: Number(form.category),
        discount_price: form.discount_price === '' ? null : form.discount_price,
      }
      if (editingId) {
        await api.patch(`/admin/products/${editingId}/`, payload)
      } else {
        await api.post('/admin/products/', payload)
      }
      setShowForm(false)
      await load(search)
      setState((prev) => ({ ...prev, busy: false, notice: editingId ? 'Product updated.' : 'Product created.' }))
    } catch (error) {
      setState((prev) => ({ ...prev, busy: false, error: extractError(error) }))
    }
  }

  const deleteProduct = async (id) => {
    setState((prev) => ({ ...prev, busy: true, error: null, notice: null }))
    try {
      await api.delete(`/admin/products/${id}/`)
      await load(search)
      setState((prev) => ({ ...prev, busy: false, notice: 'Product deleted.' }))
    } catch (error) {
      setState((prev) => ({ ...prev, busy: false, error: extractError(error) }))
    }
  }

  const addVariant = async (event) => {
    event.preventDefault()
    if (!variantProduct) return
    setState((prev) => ({ ...prev, busy: true, error: null, notice: null }))
    try {
      await api.post('/admin/variants/', {
        product: variantProduct.id,
        ...variantForm,
        stock_quantity: Number(variantForm.stock_quantity),
      })
      if (imageUrl.trim()) {
        await api.post('/admin/product-images/', {
          product: variantProduct.id,
          image_url: imageUrl.trim(),
          is_primary: variantProduct.images.length === 0,
        })
        setImageUrl('')
      }
      await load(search)
      setVariantProduct(null)
      setState((prev) => ({ ...prev, busy: false, notice: 'Variant saved.' }))
    } catch (error) {
      setState((prev) => ({ ...prev, busy: false, error: extractError(error) }))
    }
  }

  const updateStock = async (variant, stock) => {
    setState((prev) => ({ ...prev, busy: true, error: null }))
    try {
      await api.patch(`/admin/variants/${variant.id}/`, { stock_quantity: Math.max(0, stock) })
      await load(search)
      setState((prev) => ({ ...prev, busy: false, notice: `Stock updated for ${variant.sku}.` }))
    } catch (error) {
      setState((prev) => ({ ...prev, busy: false, error: extractError(error) }))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-ink sm:text-3xl">Products</h1>
          <p className="mt-1 text-sm text-muted">Manage catalog items, variants, and stock levels.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="bg-atomic-tangerine-300 px-4 py-2 text-sm font-bold text-white hover:bg-atomic-tangerine-200"
        >
          Add product
        </button>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); load(search) }}
        className="flex gap-2 border border-ink/15 bg-surface-elevated p-4"
      >
        <input
          type="search"
          aria-label="Search products"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by product name or slug"
          className="min-h-10 flex-1 border border-control-line bg-surface-elevated px-3 py-2 text-sm"
        />
        <button type="submit" className="min-h-10 bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">
          Search
        </button>
      </form>

      {state.error && <ErrorState message={state.error} onRetry={() => load(search)} />}
      {state.notice && (
        <div className="border border-primary/30 bg-primary/5 p-3 text-sm font-medium text-ink" role="status">
          {state.notice}
        </div>
      )}

      {showForm && (
        <form onSubmit={saveProduct} className="space-y-4 border border-ink/20 bg-surface-elevated p-4 sm:p-6">
          <h2 className="font-heading text-lg font-semibold text-ink">
            {editingId ? 'Edit product' : 'New product'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prod-name" className="block text-xs font-semibold text-ink">Name</label>
              <input id="prod-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 min-h-10 w-full border border-control-line px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="prod-cat" className="block text-xs font-semibold text-ink">Category</label>
              <select id="prod-cat" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 min-h-10 w-full border border-control-line bg-surface-elevated px-3 py-2 text-sm">
                <option value="">Select category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="prod-base" className="block text-xs font-semibold text-ink">Base price</label>
              <input id="prod-base" type="number" step="0.01" min="0" required value={form.base_price} onChange={(e) => setForm({ ...form, base_price: e.target.value })} className="mt-1 min-h-10 w-full border border-control-line px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="prod-disc" className="block text-xs font-semibold text-ink">Discount price</label>
              <input id="prod-disc" type="number" step="0.01" min="0" value={form.discount_price} onChange={(e) => setForm({ ...form, discount_price: e.target.value })} className="mt-1 min-h-10 w-full border border-control-line px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="prod-status" className="block text-xs font-semibold text-ink">Status</label>
              <select id="prod-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mt-1 min-h-10 w-full border border-control-line bg-surface-elevated px-3 py-2 text-sm">
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <label className="flex items-center gap-2 pt-5 text-sm font-medium text-ink">
              <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />
              Featured product
            </label>
          </div>
          <div>
            <label htmlFor="prod-desc" className="block text-xs font-semibold text-ink">Description</label>
            <textarea id="prod-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full border border-control-line px-3 py-2 text-sm" />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={state.busy} className="bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60">
              {state.busy ? 'Saving...' : 'Save product'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="border border-ink/25 px-4 py-2 text-sm font-semibold text-ink">
              Cancel
            </button>
          </div>
        </form>
      )}

      {variantProduct && (
        <form onSubmit={addVariant} className="space-y-4 border border-ink/20 bg-surface-elevated p-4 sm:p-6">
          <h2 className="font-heading text-lg font-semibold text-ink">
            Add variant: {variantProduct.name}
          </h2>
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="var-size" className="block text-xs font-semibold text-ink">Size</label>
              <input id="var-size" required value={variantForm.size} onChange={(e) => setVariantForm({ ...variantForm, size: e.target.value })} className="mt-1 min-h-10 w-full border border-control-line px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="var-color" className="block text-xs font-semibold text-ink">Color</label>
              <input id="var-color" required value={variantForm.color} onChange={(e) => setVariantForm({ ...variantForm, color: e.target.value })} className="mt-1 min-h-10 w-full border border-control-line px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="var-stock" className="block text-xs font-semibold text-ink">Stock</label>
              <input id="var-stock" type="number" min="0" required value={variantForm.stock_quantity} onChange={(e) => setVariantForm({ ...variantForm, stock_quantity: e.target.value })} className="mt-1 min-h-10 w-full border border-control-line px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="var-img" className="block text-xs font-semibold text-ink">Image URL (optional)</label>
              <input id="var-img" type="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="mt-1 min-h-10 w-full border border-control-line px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={state.busy} className="bg-primary px-4 py-2 text-sm font-semibold text-white">Save variant</button>
            <button type="button" onClick={() => setVariantProduct(null)} className="border border-ink/25 px-4 py-2 text-sm font-semibold">Close</button>
          </div>
        </form>
      )}

      {state.loading && <Loading variant="list" label="Loading products..." />}
      {!state.loading && products.length === 0 && (
        <EmptyState title="No products found" description="Create a product to start selling." />
      )}
      {!state.loading && products.length > 0 && (
        <div className="overflow-x-auto border border-ink/15 bg-surface-elevated">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/15 bg-surface-muted font-accent text-xs uppercase tracking-[0.08em] text-muted">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Variants &amp; stock</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {products.map((product) => (
                <tr key={product.id}>
                  <td className="px-4 py-3 font-semibold text-ink">
                    {product.name}
                    <div className="text-xs font-normal text-muted">{product.slug}</div>
                  </td>
                  <td className="px-4 py-3 text-muted">{product.category_name}</td>
                  <td className="px-4 py-3">{readableStatus(product.status)}</td>
                  <td className="px-4 py-3">
                    {product.variants.length === 0 ? (
                      <span className="text-xs text-muted">No variants</span>
                    ) : (
                      <div className="space-y-1">
                        {product.variants.map((v) => (
                          <div key={v.id} className="flex items-center gap-2 text-xs">
                            <span>{v.size}/{v.color}: <strong>{v.stock_quantity}</strong></span>
                            <button type="button" onClick={() => updateStock(v, v.stock_quantity + 1)} className="border border-ink/20 px-1.5 py-0.5 hover:bg-surface-muted">+</button>
                            <button type="button" onClick={() => updateStock(v, v.stock_quantity - 1)} className="border border-ink/20 px-1.5 py-0.5 hover:bg-surface-muted">-</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{formatPrice(product.price)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setVariantProduct(product)} className="text-xs font-semibold text-primary hover:underline">
                        + Variant
                      </button>
                      <button type="button" onClick={() => openEdit(product)} className="text-xs font-semibold text-ink hover:underline">
                        Edit
                      </button>
                      <button type="button" onClick={() => deleteProduct(product.id)} className="text-xs font-semibold text-danger hover:underline">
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
