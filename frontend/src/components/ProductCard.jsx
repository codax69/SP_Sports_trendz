import { useRef } from 'react'

import { Link } from 'react-router-dom'

import ProductImage from './ProductImage'
import { gsap, prefersReducedMotion, useGSAP } from '../lib/gsap'
import { formatPrice } from '../utils/format'

export default function ProductCard({ product, surface = 'light' }) {
  const cardRef = useRef(null)
  const linkRef = useRef(null)
  const frameRef = useRef(null)

  useGSAP(
    (_context, contextSafe) => {
      const link = linkRef.current
      const frame = frameRef.current
      if (!link || !frame) return

      const getImg = () => frame.querySelector('img')

      const onEnter = contextSafe(() => {
        if (prefersReducedMotion()) return
        gsap.to(frame, { y: -4, duration: 0.24, ease: 'power2.out', overwrite: 'auto' })
        const img = getImg()
        if (img) gsap.to(img, { scale: 1.06, duration: 0.35, ease: 'power2.out', overwrite: 'auto' })
      })

      const onLeave = contextSafe(() => {
        const img = getImg()
        if (prefersReducedMotion()) {
          gsap.set(frame, { clearProps: 'transform' })
          if (img) gsap.set(img, { clearProps: 'transform' })
          return
        }
        gsap.to(frame, { y: 0, scale: 1, duration: 0.28, ease: 'power3.out', overwrite: 'auto' })
        if (img) gsap.to(img, { scale: 1, duration: 0.35, ease: 'power3.out', overwrite: 'auto' })
      })

      const onDown = contextSafe(() => {
        if (prefersReducedMotion()) return
        gsap.to(frame, { scale: 0.985, y: 0, duration: 0.1, ease: 'power2.out', overwrite: 'auto' })
      })

      const onUp = contextSafe((event) => {
        if (prefersReducedMotion()) return
        const isHovering = event.pointerType === 'mouse'
        gsap.to(frame, {
          scale: 1,
          y: isHovering ? -4 : 0,
          duration: 0.18,
          ease: 'power2.out',
          overwrite: 'auto',
        })
      })

      link.addEventListener('pointerenter', onEnter)
      link.addEventListener('pointerleave', onLeave)
      link.addEventListener('pointerdown', onDown)
      link.addEventListener('pointerup', onUp)
      link.addEventListener('pointercancel', onLeave)
      link.addEventListener('blur', onLeave)

      return () => {
        link.removeEventListener('pointerenter', onEnter)
        link.removeEventListener('pointerleave', onLeave)
        link.removeEventListener('pointerdown', onDown)
        link.removeEventListener('pointerup', onUp)
        link.removeEventListener('pointercancel', onLeave)
        link.removeEventListener('blur', onLeave)
      }
    },
    { scope: cardRef },
  )

  const hasSale = Boolean(product.discount_price)
  const isDark = surface === 'dark'

  return (
    <article ref={cardRef} data-reveal-card="" className="group min-w-0">
      <Link
        ref={linkRef}
        to={`/products/${product.slug}`}
        data-gsap-motion=""
        className={`block ${isDark ? 'focus-visible:outline-white' : 'focus-visible:outline-primary'}`}
      >
          <div
          ref={frameRef}
          className={`relative aspect-[4/5] overflow-hidden border-2 bg-surface-elevated ${
            isDark ? 'border-chalk/30' : 'border-ink'
          }`}
        >
          <ProductImage
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover"
          />
          {(product.is_featured || hasSale) && (
            <div className="pointer-events-none absolute left-0 top-0 flex flex-col items-start gap-1 p-2">
              {hasSale && (
                <span className="border border-ink bg-pink px-2.5 py-1 text-xs font-semibold leading-none text-ink">
                  Sale
                </span>
              )}
              {product.is_featured && (
                <span className="bg-ink px-2.5 py-1 text-xs font-semibold leading-none text-butter">
                  Drop
                </span>
              )}
            </div>
          )}
        </div>

        <div
          className={`border-b-2 pb-3 pt-3 transition-colors ${
            isDark
              ? 'border-chalk/25 group-hover:border-pink'
              : 'border-ink group-hover:border-cobalt'
          }`}
        >
          <h3
            className={`font-body text-base font-bold leading-snug transition-colors ${
              isDark
                ? 'text-chalk group-hover:text-pink'
                : 'text-ink group-hover:text-primary'
            }`}
          >
            {product.name}
          </h3>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
            <span className={`font-body text-base font-bold ${isDark ? 'text-white' : 'text-ink'}`}>
              {formatPrice(product.price)}
            </span>
            {hasSale && (
              <span className={`text-sm line-through ${isDark ? 'text-white/55' : 'text-muted'}`}>
                {formatPrice(product.base_price)}
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  )
}
