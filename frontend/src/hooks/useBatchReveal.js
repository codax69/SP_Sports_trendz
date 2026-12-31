import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'

/**
 * Staggers a batch of elements sequentially (one-by-one) on enter/scroll.
 * Respects prefers-reduced-motion and clears transforms on completion so hover
 * motion stays unblocked.
 */
export function useBatchReveal(
  containerRef,
  {
    selector = '[data-reveal-card]',
    y = 24,
    duration = 0.5,
    stagger = 0.08,
    dependencies = [],
    enabled = true,
  } = {},
) {
  useGSAP(
    () => {
      const container = containerRef.current
      if (!enabled || !container) return

      const items = Array.from(container.querySelectorAll(selector))
      if (!items.length) return

      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const threshold = window.innerHeight * 0.92
        const visibleNow = []
        const belowFold = []

        for (const item of items) {
          if (item.getBoundingClientRect().top <= threshold) {
            visibleNow.push(item)
          } else {
            belowFold.push(item)
          }
        }

        if (visibleNow.length) {
          gsap.from(visibleNow, {
            autoAlpha: 0,
            y,
            duration,
            stagger,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
          })
        }

        if (belowFold.length) {
          gsap.set(belowFold, { autoAlpha: 0, y })
          ScrollTrigger.batch(belowFold, {
            start: 'top 92%',
            once: true,
            interval: 0.08,
            batchMax: 4,
            onEnter: (batch) => {
              gsap.to(batch, {
                autoAlpha: 1,
                y: 0,
                duration,
                stagger,
                ease: 'power3.out',
                clearProps: 'transform,opacity,visibility',
                overwrite: 'auto',
              })
            },
          })
        }
      })

      return () => mm.revert()
    },
    { scope: containerRef, dependencies: [enabled, ...dependencies] },
  )
}
