import { useCallback, useEffect, useState } from 'react'

import { Link } from 'react-router-dom'

import { cachedGet, extractError } from '../api/client'
import Loading from '../components/Loading'
import ProductCard from '../components/ProductCard'
import { EmptyState, ErrorState } from '../components/StateViews'
import { usePageTitle } from '../hooks/usePageTitle'
import { getImageUrl } from '../utils/format'

export default function Home() {
  usePageTitle('Home')
  const [data, setData] = useState({ categories: [], featured: [], latest: [] })
  const [state, setState] = useState({ loading: true, error: null })
  const [retryCount, setRetryCount] = useState(0)

  const handleRetry = useCallback(() => {
    setState({ loading: true, error: null })
    setRetryCount((count) => count + 1)
  }, [])

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const [categories, featured, latest] = await Promise.all([
          cachedGet('/categories/', {}, 300_000),
          cachedGet('/products/', { params: { featured: 'true', page_size: 4 } }, 60_000),
          cachedGet('/products/', { params: { sort: 'newest', page_size: 4 } }, 60_000),
        ])
        if (active) {
          setData({
            categories: categories.data,
            featured: featured.data.results,
            latest: latest.data.results,
          })
          setState({ loading: false, error: null })
        }
      } catch (error) {
        if (active) setState({ loading: false, error: extractError(error) })
      }
    }
    load()
    return () => { active = false }
  }, [retryCount])

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-2xl bg-gray-900 px-6 py-12 text-white sm:px-12 sm:py-16">
        <div className="relative z-10 max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-widest text-red-400">New season</p>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-5xl">
            Built for every move.
          </h1>
          <p className="mt-4 text-sm text-gray-300 sm:text-base">
            Lightweight sportswear and everyday essentials. Pick your size and color, pay online or on delivery.
          </p>
          <Link to="/products" className="mt-6 inline-block rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700">
            Shop collection
          </Link>
        </div>
        <img
          src={getImageUrl('/hero.svg')}
          alt="Sportswear collection"
          className="pointer-events-none absolute -right-10 -top-6 hidden h-72 w-72 object-contain opacity-70 md:block"
        />
      </section>

      {state.loading && <Loading label="Loading store..." />}
      {state.error && <ErrorState message={state.error} onRetry={handleRetry} />}

      {!state.loading && !state.error && (
        <>
          {data.categories.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-gray-900">Shop by category</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {data.categories.map((category) => (
                  <Link
                    key={category.id}
                    to={`/products?category=${category.slug}`}
                    className="rounded-xl border border-gray-200 bg-white p-4 text-center font-semibold text-gray-900 transition hover:border-red-300 hover:text-red-600"
                  >
                    {category.image ? (
                      <img src={getImageUrl(category.image)} alt={category.name} loading="lazy" className="mx-auto mb-2 h-20 w-20 rounded-lg object-cover" />
                    ) : null}
                    {category.name}
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Featured</h2>
              <Link to="/products?featured=true" className="text-sm font-semibold text-red-600 hover:underline">View all</Link>
            </div>
            {data.featured.length ? (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {data.featured.map((product) => <ProductCard key={product.id} product={product} />)}
              </div>
            ) : <div className="mt-4"><EmptyState description="No featured products yet." /></div>}
          </section>

          <section>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">New arrivals</h2>
              <Link to="/products" className="text-sm font-semibold text-red-600 hover:underline">View all</Link>
            </div>
            {data.latest.length ? (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {data.latest.map((product) => <ProductCard key={product.id} product={product} />)}
              </div>
            ) : <div className="mt-4"><EmptyState description="No products yet." /></div>}
          </section>
        </>
      )}
    </div>
  )
}
