import { useEffect } from 'react'

import { Link } from 'react-router-dom'

import { useDispatch, useSelector } from 'react-redux'

import { extractError } from '../api/client'
import Loading from '../components/Loading'
import { EmptyState, ErrorState } from '../components/StateViews'
import { usePageTitle } from '../hooks/usePageTitle'
import { fetchCart, removeCartItem, updateCartItem } from '../store/cartSlice'
import { formatPrice, getImageUrl } from '../utils/format'

export default function Cart() {
  usePageTitle('Cart')
  const dispatch = useDispatch()
  const { data, loading, error } = useSelector((state) => state.cart)

  useEffect(() => {
    dispatch(fetchCart())
  }, [dispatch])

  const handleQuantity = async (item, next) => {
    if (next < 1 || next > item.stock_quantity) return
    await dispatch(updateCartItem({ id: item.id, quantity: next }))
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-gray-900">Your cart</h1>
      {loading && <Loading label="Loading cart..." />}
      {error && <ErrorState message={extractError(error)} onRetry={() => dispatch(fetchCart())} />}
      {!loading && !error && (
        data.items.length === 0 ? (
          <EmptyState
            title="Your cart is empty"
            description="Browse the collection and add something you like."
            action={<Link to="/products" className="inline-block rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700">Start shopping</Link>}
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
            <div className="space-y-3">
              {data.items.map((item) => (
                <div key={item.id} className="flex gap-4 rounded-xl border border-gray-200 bg-white p-3 sm:p-4">
                  <Link to={`/products/${item.product_slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                    <img src={getImageUrl(item.image)} alt={item.product_name} loading="lazy" className="h-full w-full object-cover" />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between gap-2">
                    <div>
                      <Link to={`/products/${item.product_slug}`} className="text-sm font-bold text-gray-900 hover:text-red-600">
                        {item.product_name}
                      </Link>
                      <p className="text-xs text-gray-600">Size: {item.size} · Color: {item.color}</p>
                      <p className="mt-1 text-sm font-semibold text-gray-900">{formatPrice(item.unit_price)}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="inline-flex items-center rounded-lg border border-gray-300">
                        <button type="button" aria-label="Decrease quantity" onClick={() => handleQuantity(item, item.quantity - 1)} className="px-3 py-1 text-sm font-bold hover:bg-gray-100">−</button>
                        <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                        <button type="button" aria-label="Increase quantity" disabled={item.quantity >= item.stock_quantity} onClick={() => handleQuantity(item, item.quantity + 1)} className="px-3 py-1 text-sm font-bold hover:bg-gray-100 disabled:opacity-40">+</button>
                      </div>
                      <button type="button" onClick={() => dispatch(removeCartItem(item.id))} className="text-xs font-semibold text-red-600 hover:underline">Remove</button>
                      <span className="ml-auto text-sm font-bold text-gray-900">{formatPrice(item.line_total)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <aside className="h-fit rounded-xl border border-gray-200 bg-white p-5">
              <h2 className="text-base font-bold text-gray-900">Order summary</h2>
              <div className="mt-4 flex justify-between text-sm text-gray-700">
                <span>Items ({data.item_count})</span>
                <span className="font-semibold">{formatPrice(data.subtotal)}</span>
              </div>
              <div className="mt-3 border-t border-gray-200 pt-3 flex justify-between text-base font-extrabold text-gray-900">
                <span>Subtotal</span>
                <span>{formatPrice(data.subtotal)}</span>
              </div>
              <p className="mt-2 text-xs text-gray-500">Shipping and taxes are calculated at checkout.</p>
              <Link to="/checkout" className="mt-5 block rounded-lg bg-red-600 px-4 py-2.5 text-center text-sm font-bold text-white hover:bg-red-700">
                Proceed to checkout
              </Link>
            </aside>
          </div>
        )
      )}
    </div>
  )
}
