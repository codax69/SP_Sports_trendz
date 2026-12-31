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
        const revealItems = section.querySelectorAll('[data-abstract-reveal]')
        if (revealItems.length) {
          gsap.from(revealItems, {
            autoAlpha: 0,
            y: 24,
            duration: 0.55,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
            scrollTrigger: {
              trigger: section,
              start: 'top 84%',
              once: true,
            },
          })
        }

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
      id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-20 border-y-2 border-ink bg-primary text-white"
    >
      <div className="mx-auto grid w-full max-w-7xl items-stretch lg:grid-cols-[1.02fr_0.98fr]">
        <div className="flex flex-col justify-center px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <h2
            id="about-heading"
            data-abstract-reveal=""
            className="font-heading text-3xl font-bold uppercase leading-[1.02] text-white sm:text-5xl"
          >
            Made for movement.
          </h2>
          <p data-abstract-reveal="" className="mt-5 max-w-prose text-base leading-relaxed text-white/85 sm:text-lg">
            SP Sports Trendz builds practical activewear and sportswear for daily training.
            Breathable weaves, durable stitching, and sharp athletic cuts carry cleanly from
            gym sessions to the street.
          </p>

          <dl className="mt-8 grid gap-6 border-t border-white/25 pt-6 sm:grid-cols-2">
            {PILLARS.map((item) => (
              <div key={item.title} data-abstract-reveal="">
                <dt className="font-accent text-xs uppercase tracking-[0.16em] text-beige">
                  {item.title}
                </dt>
                <dd className="mt-2 text-sm leading-relaxed text-white/80">
                  {item.body}
                </dd>
              </div>
            ))}
          </dl>

          <div data-abstract-reveal="" className="mt-9">
            <Link
              ref={exploreRef}
              to="/products"
              className="inline-flex min-h-12 items-center justify-center border-2 border-ink bg-pink px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-butter focus-visible:outline-pink motion-reduce:transition-none"
            >
              Explore collection
            </Link>
          </div>
        </div>

        <div data-abstract-reveal="" className="relative overflow-hidden border-t-2 border-ink bg-ink lg:border-l-2 lg:border-t-0">
          <svg
            ref={artRef}
            viewBox="0 0 600 460"
            fill="none"
            role="img"
            aria-label="Abstract slanted athletic planes echoing the SP Sports Trendz mark"
            className="block h-full min-h-72 w-full object-cover"
          >
            <g stroke="#1a659e" strokeOpacity="0.24" strokeWidth="1">
              <path d="M 90 -40 L -20 500" />
              <path d="M 210 -40 L 100 500" />
              <path d="M 330 -40 L 220 500" />
              <path d="M 450 -40 L 340 500" />
              <path d="M 570 -40 L 460 500" />
            </g>

            <g data-layer="back">
              <polygon points="150,-20 430,-20 330,480 50,480" fill="#002f53" />
              <polygon points="360,-20 620,-20 520,480 260,480" fill="#2341D5" />
              <polygon points="480,-20 540,-20 440,480 380,480" fill="#1a659e" />
            </g>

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
