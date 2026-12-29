import { useEffect, useMemo, useState } from 'react'

import { Link, useNavigate, useParams } from 'react-router-dom'

import { useDispatch, useSelector } from 'react-redux'

import { api, extractError } from '../api/client'
import Loading from '../components/Loading'
import { ErrorState } from '../components/StateViews'
import { usePageTitle } from '../hooks/usePageTitle'
import { addToCart } from '../store/cartSlice'
import { formatPrice, getImageUrl, readableStatus } from '../utils/format'

export default function ProductDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)
  const [product, setProduct] = useState(null)
  const [loadedSlug, setLoadedSlug] = useState('')
  const [state, setState] = useState({ loading: true, error: null, actionError: null, adding: false })
  const [size, setSize] = useState('')
  const [color, setColor] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [mainImage, setMainImage] = useState('')

  usePageTitle(product?.name || 'Product')

  useEffect(() => {
    let active = true
    api.get(`/products/${slug}/`)
      .then((res) => {
        if (!active) return
        setProduct(res.data)
        const firstAvailable = res.data.variants.find((v) => v.stock_quantity > 0) || res.data.variants[0]
        setSize(firstAvailable?.size || '')
        setColor(firstAvailable?.color || '')
        setMainImage(res.data.images[0]?.image_url || '')
        setQuantity(1)
        setLoadedSlug(slug)
        setState({ loading: false, error: null, actionError: null })
      })
      .catch((error) => {
        if (active) {
          setLoadedSlug(slug)
          setState({ loading: false, error: extractError(error), actionError: null })
        }
      })
    return () => { active = false }
  }, [slug])

  const sizes = useMemo(() => [...new Set(product?.variants.map((v) => v.size) || [])], [product])
  const colors = useMemo(() => [...new Set(product?.variants.map((v) => v.color) || [])], [product])

  const selectedVariant = product?.variants.find(
    (v) => v.size === size && v.color === color
  )

  const handleAdd = async () => {
    if (!selectedVariant || selectedVariant.stock_quantity < 1) return
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(`/products/${slug}`)}`)
      return
    }
    setState((prev) => ({ ...prev, adding: true, actionError: null }))
    const result = await dispatch(addToCart({ variant_id: selectedVariant.id, quantity }))
    setState((prev) => ({ ...prev, adding: false }))
    if (addToCart.fulfilled.match(result)) {
      navigate('/cart')
    } else {
      setState((prev) => ({ ...prev, actionError: extractError(result.payload) }))
    }
  }

  if (state.loading || loadedSlug !== slug) return <Loading label="Loading product..." />
  if (state.error) return <ErrorState message={state.error} onRetry={() => window.location.reload()} />
  if (!product) return null

  const images = product.images.length
    ? product.images
    : [{ id: 'default', image_url: mainImage || '/images/placeholder.svg' }]

  return (
    <div className="space-y-6">
      <nav className="text-sm text-gray-500" aria-label="Breadcrumb">
        <Link to="/products" className="hover:text-red-600">Shop</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-900">{product.name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <div className="aspect-square overflow-hidden rounded-2xl border border-gray-200 bg-gray-100">
            <img src={getImageUrl(mainImage || images[0].image_url)} alt={product.name} className="h-full w-full object-cover" />
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map((image) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setMainImage(image.image_url)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${mainImage === image.image_url ? 'border-red-600' : 'border-transparent'}`}
                  aria-label="View product image"
                >
                  <img src={getImageUrl(image.image_url)} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">{product.name}</h1>
            <p className="mt-2 text-2xl font-bold text-gray-900">{formatPrice(selectedVariant?.price ?? product.price)}</p>
            {product.discount_price && (
              <p className="text-sm text-gray-500 line-through">{formatPrice(product.base_price)}</p>
            )}
          </div>
          <p className="text-sm leading-relaxed text-gray-600">{product.description || 'Quality sportswear made for everyday comfort.'}</p>

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-gray-700">Size</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {sizes.map((option) => {
                const available = sizes.some((s) => s === option) && product.variants.some((v) => v.size === option && v.stock_quantity > 0)
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={!available}
                    onClick={() => setSize(option)}
                    className={`min-w-11 rounded-lg border px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40 ${size === option ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 bg-white text-gray-800'}`}
                  >
                    {option}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-gray-700">Color</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {colors.map((option) => {
                const available = product.variants.some((v) => v.color === option && v.stock_quantity > 0)
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={!available}
                    onClick={() => setColor(option)}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40 ${color === option ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 bg-white text-gray-800'}`}
                  >
                    {option}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="text-sm">
            {selectedVariant ? (
              selectedVariant.stock_quantity > 0 ? (
                <span className="font-medium text-green-700">In stock ({selectedVariant.stock_quantity} available)</span>
              ) : (
                <span className="font-medium text-red-700">Out of stock for this combination</span>
              )
            ) : (
              <span className="font-medium text-amber-700">Please select a size and color</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-gray-700" htmlFor="quantity">Quantity</label>
            <input
              id="quantity"
              type="number"
              min="1"
              max={selectedVariant?.stock_quantity || 1}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              disabled={!selectedVariant || selectedVariant.stock_quantity < 1}
              className="w-20 rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-50"
            />
          </div>

          {state.actionError && <ErrorState message={state.actionError} />}

          <button
            type="button"
            disabled={state.adding || !selectedVariant || selectedVariant.stock_quantity < quantity}
            onClick={handleAdd}
            className="w-full rounded-lg bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {state.adding ? 'Adding...' : 'Add to cart'}
          </button>
          <p className="text-xs text-gray-500">Status: {readableStatus(product.status)} · SKU: {selectedVariant?.sku || '—'}</p>
        </div>
      </div>
    </div>
  )
}
