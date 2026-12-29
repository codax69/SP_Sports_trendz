import { useRef } from 'react'

import { Link } from 'react-router-dom'

import { useGsapButton } from '../hooks/useGsapButton'
import { gsap, useGSAP } from '../lib/gsap'

const PILLARS = [
  {
    title: 'Breathable fabrics',
    body: 'Lightweight weaves chosen to stay comfortable through long workouts and humid runs.',
  },
  {
    title: 'Athletic fit',
    body: 'Clean silhouettes shaped for training, running, and everyday wear between sessions.',
  },
]

export default function BrandAbstract() {
  const sectionRef = useRef(null)
  const artRef = useRef(null)
  const exploreRef = useGsapButton({ hoverScale: 1.02 })

  useGSAP(
    () => {
      const section = sectionRef.current
      const art = artRef.current
      if (!section || !art) return

      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const backLayer = art.querySelector('[data-layer="back"]')
        const midLayer = art.querySelector('[data-layer="mid"]')
        const frontLayer = art.querySelector('[data-layer="front"]')

        const trigger = {
          trigger: section,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        }

        if (backLayer) {
          gsap.fromTo(backLayer, { x: -16 }, { x: 18, ease: 'none', scrollTrigger: trigger })
        }
        if (midLayer) {
          gsap.fromTo(midLayer, { x: 12 }, { x: -14, ease: 'none', scrollTrigger: trigger })
        }
        if (frontLayer) {
          gsap.fromTo(frontLayer, { x: -24 }, { x: 26, ease: 'none', scrollTrigger: trigger })
        }
      })

      return () => mm.revert()
    },
    { scope: sectionRef },
  )

  return (
    <section
      ref={sectionRef}
      id="collection"
      aria-labelledby="about-heading"
      className="scroll-mt-20 border-b border-ink/15 bg-surface-elevated"
    >
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:px-8 lg:py-24">
        <div className="max-w-xl">
          <h2
            id="about-heading"
            className="font-heading text-3xl font-bold leading-tight text-ink sm:text-4xl"
          >
            Made for movement.
          </h2>
          <p className="mt-5 max-w-prose text-base leading-relaxed text-muted sm:text-lg">
            SP Sports Trendz builds practical activewear and sportswear for daily training.
            Breathable weaves, durable stitching, and sharp athletic cuts carry cleanly from
            gym sessions to the street.
          </p>

          <dl className="mt-8 grid gap-6 border-t border-ink/15 pt-6 sm:grid-cols-2">
            {PILLARS.map((item) => (
              <div key={item.title}>
                <dt className="font-accent text-xs uppercase tracking-[0.16em] text-ink">
                  {item.title}
                </dt>
                <dd className="mt-2 text-sm leading-relaxed text-muted">
                  {item.body}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-8">
            <Link
              ref={exploreRef}
              to="/products"
              className="inline-flex min-h-12 items-center justify-center bg-ink px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary focus-visible:outline-primary motion-reduce:transition-none"
            >
              Explore collection
            </Link>
          </div>
        </div>

        <div className="relative overflow-hidden border border-ink/15 bg-ink">
          <svg
            ref={artRef}
            viewBox="0 0 600 460"
            fill="none"
            role="img"
            aria-label="Abstract slanted athletic planes echoing the SP Sports Trendz mark"
            className="block aspect-[4/3] w-full sm:aspect-[5/4] lg:aspect-[6/5]"
          >
            {/* Base architectural diagonal lines matching -12° brand slant */}
            <g stroke="#1a659e" strokeOpacity="0.24" strokeWidth="1">
              <path d="M 90 -40 L -20 500" />
              <path d="M 210 -40 L 100 500" />
              <path d="M 330 -40 L 220 500" />
              <path d="M 450 -40 L 340 500" />
              <path d="M 570 -40 L 460 500" />
            </g>

            {/* Back structural azure planes */}
            <g data-layer="back">
              <polygon points="150,-20 430,-20 330,480 50,480" fill="#002f53" />
              <polygon points="360,-20 620,-20 520,480 260,480" fill="#004e89" />
              <polygon points="480,-20 540,-20 440,480 380,480" fill="#1a659e" />
            </g>

            {/* Mid watermark echo of the chamfered SP monogram */}
            <g
              data-layer="mid"
              transform="translate(115 110) scale(8.8) skewX(-12)"
              stroke="#fcfcf6"
              strokeOpacity="0.22"
              strokeWidth="0.6"
              fill="none"
            >
              <path d="M 4 0 H 20 V 6 H 6 V 13 H 20 V 28 L 16 32 H 0 V 26 H 14 V 19 H 0 V 4 Z" />
              <path d="M 24 0 H 40 L 44 4 V 15 L 40 19 H 30 V 32 H 24 Z M 30 6 V 13 H 38 V 6 Z" />
            </g>

            {/* Front dynamic momentum cuts */}
            <g data-layer="front">
              <polygon points="30,365 490,365 468,402 8,402" fill="#ff6b35" />
              <polygon points="140,418 575,418 564,436 129,436" fill="#fcfcf6" />
              <polygon points="455,65 555,65 520,235 420,235" fill="#b83100" />
              <polygon points="85,78 215,78 205,118 75,118" fill="#fcfcf6" fillOpacity="0.92" />
              <polygon points="56,136 142,136 135,152 49,152" fill="#ff6b35" />
            </g>
          </svg>
        </div>
      </div>
    </section>
  )
}
