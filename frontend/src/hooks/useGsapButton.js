import { useRef } from 'react'

import { gsap, prefersReducedMotion, useGSAP } from '../lib/gsap'

/**
 * Attaches GSAP hover, press, and optional subtle magnetic motion to a button/link ref.
 * Event listeners are bound inside useGSAP so React 19 hook rules and cleanup stay strict.
 */
export function useGsapButton({ magnetic = false, maxOffset = 4, hoverScale = 1.02 } = {}) {
  const ref = useRef(null)

  useGSAP(
    (_context, contextSafe) => {
      const el = ref.current
      if (!el) return

      el.setAttribute('data-gsap-motion', '')

      const reset = contextSafe(() => {
        if (prefersReducedMotion()) {
          gsap.set(el, { clearProps: 'transform' })
          return
        }
        gsap.to(el, {
          x: 0,
          y: 0,
          scale: 1,
          duration: 0.28,
          ease: 'power3.out',
          overwrite: 'auto',
        })
      })

      const onPointerEnter = contextSafe(() => {
        if (prefersReducedMotion()) return
        gsap.to(el, {
          y: -2,
          scale: hoverScale,
          duration: 0.2,
          ease: 'power2.out',
          overwrite: 'auto',
        })
      })

      const onPointerMove = contextSafe((event) => {
        if (!magnetic || event.pointerType !== 'mouse' || prefersReducedMotion()) return
        const rect = el.getBoundingClientRect()
        const relX = (event.clientX - rect.left - rect.width / 2) / (rect.width / 2)
        const relY = (event.clientY - rect.top - rect.height / 2) / (rect.height / 2)
        gsap.to(el, {
          x: Math.max(-1, Math.min(1, relX)) * maxOffset,
          y: Math.max(-1, Math.min(1, relY)) * maxOffset - 1,
          duration: 0.25,
          ease: 'power2.out',
          overwrite: 'auto',
        })
      })

      const onPointerDown = contextSafe(() => {
        if (prefersReducedMotion()) return
        gsap.to(el, {
          y: 1,
          scale: 0.97,
          duration: 0.1,
          ease: 'power2.out',
          overwrite: 'auto',
        })
      })

      const onPointerUp = contextSafe((event) => {
        if (prefersReducedMotion()) return
        const isHovering = event.pointerType === 'mouse'
        gsap.to(el, {
          y: isHovering ? -2 : 0,
          scale: isHovering ? hoverScale : 1,
          duration: 0.18,
          ease: 'power2.out',
          overwrite: 'auto',
        })
      })

      el.addEventListener('pointerenter', onPointerEnter)
      if (magnetic) el.addEventListener('pointermove', onPointerMove)
      el.addEventListener('pointerleave', reset)
      el.addEventListener('pointerdown', onPointerDown)
      el.addEventListener('pointerup', onPointerUp)
      el.addEventListener('pointercancel', reset)
      el.addEventListener('blur', reset)

      return () => {
        el.removeAttribute('data-gsap-motion')
        el.removeEventListener('pointerenter', onPointerEnter)
        if (magnetic) el.removeEventListener('pointermove', onPointerMove)
        el.removeEventListener('pointerleave', reset)
        el.removeEventListener('pointerdown', onPointerDown)
        el.removeEventListener('pointerup', onPointerUp)
        el.removeEventListener('pointercancel', reset)
        el.removeEventListener('blur', reset)
      }
    },
    { scope: ref, dependencies: [magnetic, maxOffset, hoverScale] },
  )

  return ref
}
