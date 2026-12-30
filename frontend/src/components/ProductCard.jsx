import { useRef } from 'react'

import { Link } from 'react-router-dom'

import ProductImage from './ProductImage'
import { gsap, prefersReducedMotion, useGSAP } from '../lib/gsap'
import { formatPrice } from '../utils/format'

export default function ProductCard({ product }) {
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
        gsap.to(frame, { y: -3, duration: 0.25, ease: 'power2.out', overwrite: 'auto' })
        const img = getImg()
        if (img) gsap.to(img, { scale: 1.05, duration: 0.35, ease: 'power2.out', overwrite: 'auto' })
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
          y: isHovering ? -3 : 0,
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

  return (
    <article ref={cardRef} className="group min-w-0">
      <Link ref={linkRef} to={`/products/${product.slug}`} data-gsap-motion="" className="block focus-visible:outline-primary">
        <div ref={frameRef} className="relative aspect-[4/5] overflow-hidden bg-surface-muted">
          <ProductImage
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover"
          />
          {(product.is_featured || hasSale) && (
            <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
              {hasSale && (
                <span className="bg-atomic-tangerine-300 px-2 py-1 font-accent text-[0.62rem] uppercase leading-none tracking-[0.14em] text-white">
                  Sale
                </span>
              )}
              {product.is_featured && (
                <span className="bg-ink px-2 py-1 font-accent text-[0.62rem] uppercase leading-none tracking-[0.14em] text-white">
                  Featured
                </span>
              )}
            </div>
          )}
        </div>

        <div className="border-b border-transparent pb-3 pt-3 transition-colors group-hover:border-ink/25">
          <h3 className="font-body text-base font-bold leading-snug text-ink transition-colors group-hover:text-primary">
            {product.name}
          </h3>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
            <span className="font-body text-base font-bold text-ink">{formatPrice(product.price)}</span>
            {hasSale && (
              <span className="text-sm text-muted line-through">{formatPrice(product.base_price)}</span>
            )}
          </div>
        </div>
      </Link>
    </article>
  )
}
