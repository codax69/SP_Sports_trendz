import { Link } from 'react-router-dom'

import { formatPrice, getImageUrl } from '../utils/format'

export default function ProductCard({ product }) {
  return (
    <Link to={`/products/${product.slug}`} className="group block overflow-hidden rounded-xl border border-gray-200 bg-white transition hover:shadow-md">
      <div className="aspect-square overflow-hidden bg-gray-100">
        <img
          src={getImageUrl(product.image)}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
      </div>
      <div className="p-3 sm:p-4">
        {product.is_featured && (
          <span className="mb-1 inline-block rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
            Featured
          </span>
        )}
        <h3 className="text-sm font-semibold text-gray-900 sm:text-base">{product.name}</h3>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-base font-bold text-gray-900">{formatPrice(product.price)}</span>
          {product.discount_price && (
            <span className="text-xs text-gray-500 line-through">{formatPrice(product.base_price)}</span>
          )}
        </div>
      </div>
    </Link>
  )
}
