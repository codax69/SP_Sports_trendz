import { useEffect, useState } from 'react'

import { useSearchParams } from 'react-router-dom'

import { cachedGet, extractError } from '../api/client'
import Loading from '../components/Loading'
import ProductCard from '../components/ProductCard'
import { EmptyState, ErrorState } from '../components/StateViews'
import { usePageTitle } from '../hooks/usePageTitle'

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
const COLORS = ['Black', 'White', 'Red', 'Blue', 'Grey', 'Green']

export default function Products() {
  usePageTitle('Shop')
  const [params, setParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [result, setResult] = useState({ results: [], count: 0, next: null, previous: null })
  const [loadedKey, setLoadedKey] = useState('')
  const [filters, setFilters] = useState({
    search: params.get('search') || '',
    category: params.get('category') || '',
    size: params.get('size') || '',
    color: params.get('color') || '',
    min_price: params.get('min_price') || '',
    max_price: params.get('max_price') || '',
    sort: params.get('sort') || 'newest',
    featured: params.get('featured') === 'true',
  })
  const [state, setState] = useState({ loading: true, error: null })

  const page = Number(params.get('page') || 1)

  useEffect(() => {
    cachedGet('/categories/', {}, 300_000).then((res) => setCategories(res.data)).catch(() => {})
  }, [])

  useEffect(() => {
    let active = true
    const query = {}
    for (const [key, value] of params.entries()) {
      if (value !== '' && key !== 'page') query[key] = value
    }
    query.page = page
    cachedGet('/products/', { params: query }, 60_000)
      .then((res) => {
        if (active) {
          setResult(res.data)
          setLoadedKey(params.toString())
          setState({ loading: false, error: null })
        }
      })
      .catch((error) => {
        if (active) {
          setLoadedKey(params.toString())
          setState({ loading: false, error: extractError(error) })
        }
      })
    return () => { active = false }
  }, [params, page])

  const applyFilters = (event) => {
    event.preventDefault()
    const next = new URLSearchParams()
    for (const [key, value] of Object.entries(filters)) {
      if (value === true) next.set(key, 'true')
      else if (value !== '' && value !== false) next.set(key, String(value))
    }
    setParams(next)
  }

  const resetFilters = () => {
    const empty = {
      search: '', category: '', size: '', color: '',
      min_price: '', max_price: '', sort: 'newest', featured: false,
    }
    setFilters(empty)
    setParams(new URLSearchParams())
  }

  const changePage = (newPage) => {
    const next = new URLSearchParams(params)
    next.set('page', String(newPage))
    setParams(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const update = (field, value) => setFilters((prev) => ({ ...prev, [field]: value }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">Shop all products</h1>
        <p className="mt-1 text-sm text-gray-600">Find your fit with filters for category, size, color and price.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <form onSubmit={applyFilters} className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900">Filters</h2>
            <button type="button" onClick={resetFilters} className="text-xs font-semibold text-red-600 hover:underline">Reset</button>
          </div>
          <label className="block text-xs font-semibold text-gray-700">
            Search
            <input
              type="search"
              value={filters.search}
              onChange={(e) => update('search', e.target.value)}
              placeholder="Product name"
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="block text-xs font-semibold text-gray-700">
            Category
            <select value={filters.category} onChange={(e) => update('category', e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal">
              <option value="">All</option>
              {categories.map((cat) => <option key={cat.id} value={cat.slug}>{cat.name}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs font-semibold text-gray-700">
              Size
              <select value={filters.size} onChange={(e) => update('size', e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal">
                <option value="">All</option>
                {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="block text-xs font-semibold text-gray-700">
              Color
              <select value={filters.color} onChange={(e) => update('color', e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal">
                <option value="">All</option>
                {COLORS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs font-semibold text-gray-700">
              Min price
              <input type="number" min="0" value={filters.min_price} onChange={(e) => update('min_price', e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" />
            </label>
            <label className="block text-xs font-semibold text-gray-700">
              Max price
              <input type="number" min="0" value={filters.max_price} onChange={(e) => update('max_price', e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" />
            </label>
          </div>
          <label className="block text-xs font-semibold text-gray-700">
            Sort by
            <select value={filters.sort} onChange={(e) => update('sort', e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal">
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="name">Name</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={filters.featured} onChange={(e) => update('featured', e.target.checked)} />
            Featured only
          </label>
          <button type="submit" className="w-full rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-700">
            Apply filters
          </button>
        </form>

        <div>
          <p className="mb-3 text-sm text-gray-600">{result.count} product{result.count === 1 ? '' : 's'}</p>
          {(state.loading || loadedKey !== params.toString()) && <Loading label="Loading products..." />}
          {state.error && <ErrorState message={state.error} onRetry={() => setParams(new URLSearchParams(params))} />}
          {!state.loading && loadedKey === params.toString() && !state.error && (
            result.results.length ? (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {result.results.map((product) => <ProductCard key={product.id} product={product} />)}
                </div>
                {(result.next || result.previous) && (
                  <div className="mt-6 flex items-center justify-center gap-4">
                    <button type="button" disabled={!result.previous} onClick={() => changePage(page - 1)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium disabled:opacity-40">
                      Previous
                    </button>
                    <span className="text-sm text-gray-600">Page {page}</span>
                    <button type="button" disabled={!result.next} onClick={() => changePage(page + 1)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium disabled:opacity-40">
                      Next
                    </button>
                  </div>
                )}
              </>
            ) : <EmptyState title="No products found" description="Try changing or clearing your filters." />
          )}
        </div>
      </div>
    </div>
  )
}
