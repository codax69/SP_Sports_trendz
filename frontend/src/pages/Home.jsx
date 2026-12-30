import { useEffect, useRef, useState } from 'react'

import { Link } from 'react-router-dom'

import landingHero from '../assets/landing-hero.jpg'
import { api, extractError } from '../api/client'
import BrandAbstract from '../components/BrandAbstract'
import { ArrowRightIcon, MouseIcon } from '../components/Icons'
import Loading from '../components/Loading'
import ProductCard from '../components/ProductCard'
import ProductImage from '../components/ProductImage'
import ShoppingBagIcon from '../components/ShoppingBagIcon'
import { EmptyState, ErrorState } from '../components/StateViews'
import { useGsapButton } from '../hooks/useGsapButton'
import { usePageTitle } from '../hooks/usePageTitle'
import { gsap, prefersReducedMotion, ScrollTrigger, useGSAP } from '../lib/gsap'

const initialData = { categories: [], featured: [], latest: [] }

export default function Home() {
  usePageTitle('Home')
  const [data, setData] = useState(initialData)
  const [state, setState] = useState({ loading: true, error: null })
  const [requestKey, setRequestKey] = useState(0)
  const [heroFailed, setHeroFailed] = useState(false)

  const pageRef = useRef(null)
  const heroRef = useRef(null)
  const heroImgRef = useRef(null)
  const heroArtRef = useRef(null)
  const heroContentRef = useRef(null)
  const scrollLinkRef = useRef(null)
  const scrollArrowRef = useRef(null)
  const categoriesGridRef = useRef(null)
  const ctaRef = useGsapButton({ magnetic: true, maxOffset: 4, hoverScale: 1.02 })

  useGSAP(
    (_context, contextSafe) => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (heroImgRef.current && heroRef.current) {
          gsap.fromTo(
            heroImgRef.current,
            { scale: 1.04, yPercent: 0 },
            {
              scale: 1.1,
              yPercent: 12,
              ease: 'none',
              scrollTrigger: {
                trigger: heroRef.current,
                start: 'top top',
                end: 'bottom top',
                scrub: true,
              },
            },
          )
        }

        if (heroContentRef.current && heroRef.current) {
          gsap.to(heroContentRef.current, {
            yPercent: -8,
            autoAlpha: 0.35,
            ease: 'none',
            scrollTrigger: {
              trigger: heroRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          })
        }

        if (heroArtRef.current && heroRef.current) {
          const back = heroArtRef.current.querySelector('[data-hero-art="back"]')
          const front = heroArtRef.current.querySelector('[data-hero-art="front"]')
          const heroTrigger = {
            trigger: heroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          }
          if (back) {
            gsap.to(back, { xPercent: -4, yPercent: 6, ease: 'none', scrollTrigger: heroTrigger })
          }
          if (front) {
            gsap.to(front, { xPercent: 5, yPercent: -5, ease: 'none', scrollTrigger: heroTrigger })
          }
        }
      })

      const scrollLink = scrollLinkRef.current
      const scrollArrow = scrollArrowRef.current
      if (!scrollLink || !scrollArrow) return () => mm.revert()

      const onScrollEnter = contextSafe(() => {
        if (prefersReducedMotion()) return
        gsap.to(scrollArrow, { y: 6, duration: 0.22, ease: 'power2.out', overwrite: 'auto' })
        gsap.to(scrollLink, { y: -1, duration: 0.22, ease: 'power2.out', overwrite: 'auto' })
      })

      const onScrollLeave = contextSafe(() => {
        if (prefersReducedMotion()) {
          gsap.set(scrollArrow, { clearProps: 'transform' })
          gsap.set(scrollLink, { clearProps: 'transform' })
          return
        }
        gsap.to(scrollArrow, { y: 0, duration: 0.26, ease: 'power3.out', overwrite: 'auto' })
        gsap.to(scrollLink, { y: 0, scale: 1, duration: 0.26, ease: 'power3.out', overwrite: 'auto' })
      })

      const onScrollDown = contextSafe(() => {
        if (prefersReducedMotion()) return
        gsap.to(scrollLink, { scale: 0.94, duration: 0.1, ease: 'power2.out', overwrite: 'auto' })
      })

      const onScrollUp = contextSafe(() => {
        if (prefersReducedMotion()) return
        gsap.to(scrollLink, { scale: 1, duration: 0.18, ease: 'power2.out', overwrite: 'auto' })
      })

      scrollLink.addEventListener('pointerenter', onScrollEnter)
      scrollLink.addEventListener('pointerleave', onScrollLeave)
      scrollLink.addEventListener('pointerdown', onScrollDown)
      scrollLink.addEventListener('pointerup', onScrollUp)
      scrollLink.addEventListener('pointercancel', onScrollLeave)
      scrollLink.addEventListener('blur', onScrollLeave)

      return () => {
        mm.revert()
        scrollLink.removeEventListener('pointerenter', onScrollEnter)
        scrollLink.removeEventListener('pointerleave', onScrollLeave)
        scrollLink.removeEventListener('pointerdown', onScrollDown)
        scrollLink.removeEventListener('pointerup', onScrollUp)
        scrollLink.removeEventListener('pointercancel', onScrollLeave)
        scrollLink.removeEventListener('blur', onScrollLeave)
      }
    },
    { scope: pageRef },
  )

  useGSAP(
    (_context, contextSafe) => {
      const grid = categoriesGridRef.current
      if (!grid) return

      const links = Array.from(grid.querySelectorAll('a[data-category-card]'))
      const cleanups = links.map((link) => {
        const onEnter = contextSafe(() => {
          if (prefersReducedMotion()) return
          const img = link.querySelector('img')
          if (img) gsap.to(img, { scale: 1.045, duration: 0.35, ease: 'power2.out', overwrite: 'auto' })
        })

        const onLeave = contextSafe(() => {
          const img = link.querySelector('img')
          if (!img) return
          if (prefersReducedMotion()) {
            gsap.set(img, { clearProps: 'transform' })
            return
          }
          gsap.to(img, { scale: 1, duration: 0.35, ease: 'power3.out', overwrite: 'auto' })
        })

        link.addEventListener('pointerenter', onEnter)
        link.addEventListener('pointerleave', onLeave)
        link.addEventListener('blur', onLeave)
        return () => {
          link.removeEventListener('pointerenter', onEnter)
          link.removeEventListener('pointerleave', onLeave)
          link.removeEventListener('blur', onLeave)
        }
      })

      return () => cleanups.forEach((fn) => fn())
    },
    { scope: categoriesGridRef, dependencies: [data.categories.length, state.loading] },
  )

  useEffect(() => {
    if (!state.loading) ScrollTrigger.refresh()
  }, [state.loading, data.categories.length, data.featured.length, data.latest.length])

  useEffect(() => {
    let active = true
    Promise.all([
        api.get('/categories/'),
        api.get('/products/', { params: { featured: 'true' } }),
        api.get('/products/', { params: { sort: 'newest' } }),
      ])
      .then(([categories, featured, latest]) => {
        if (!active) return
        setData({
          categories: categories.data,
          featured: featured.data.results.slice(0, 4),
          latest: latest.data.results.slice(0, 4),
        })
        setState({ loading: false, error: null })
      })
      .catch((error) => {
        if (active) setState({ loading: false, error: extractError(error) })
      })
    return () => { active = false }
  }, [requestKey])

  const retryStore = () => {
    setState({ loading: true, error: null })
    setRequestKey((value) => value + 1)
  }

  return (
    <div ref={pageRef}>
      <section
        ref={heroRef}
        aria-label="Featured sportswear"
        className="relative isolate flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-ink text-white"
      >
        {!heroFailed && (
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <img
              ref={heroImgRef}
              src={landingHero}
              alt="Athletes training outdoors in dark performance sportswear and activewear"
              loading="eager"
              decoding="async"
              fetchPriority="high"
              onError={() => setHeroFailed(true)}
              className="h-full w-full object-cover object-[68%_center] lg:object-center will-change-transform"
            />
          </div>
        )}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] bg-ink/60" />

        <svg
          ref={heroArtRef}
          aria-hidden="true"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          className="pointer-events-none absolute inset-0 z-[2] h-full w-full opacity-30"
        >
          {/* Back architectural diagonal grid & translucent azure speed bands */}
          <g data-hero-art="back">
            <polygon points="860,-60 1120,-60 920,960 660,960" fill="#004e89" fillOpacity="0.16" />
            <polygon points="1160,-60 1310,-60 1110,960 960,960" fill="#1a659e" fillOpacity="0.14" />
            <g stroke="#fcfcf6" strokeOpacity="0.12" strokeWidth="1.2">
              <path d="M 190 -40 L -10 940" />
              <path d="M 430 -40 L 230 940" />
              <path d="M 880 -40 L 680 940" />
              <path d="M 1240 -40 L 1040 940" />
            </g>
            {/* Subtle chamfered SP geometric outline watermark on lower left */}
            <g
              transform="translate(-40 470) scale(13.5) skewX(-12)"
              stroke="#fcfcf6"
              strokeOpacity="0.11"
              strokeWidth="0.35"
              fill="none"
            >
              <path d="M 4 0 H 20 V 6 H 6 V 13 H 20 V 28 L 16 32 H 0 V 26 H 14 V 19 H 0 V 4 Z" />
              <path d="M 24 0 H 40 L 44 4 V 15 L 40 19 H 30 V 32 H 24 Z M 30 6 V 13 H 38 V 6 Z" />
            </g>
          </g>

          {/* Front crisp athletic accent cuts echoing brand monogram */}
          <g data-hero-art="front">
            <polygon points="1240,120 1425,120 1396,255 1211,255" fill="#ff6b35" fillOpacity="0.22" />
            <polygon points="1295,272 1425,272 1419,296 1289,296" fill="#fcfcf6" fillOpacity="0.2" />
            <polygon points="-20,782 430,782 422,804 -28,804" fill="#ff6b35" fillOpacity="0.85" />
            <polygon points="60,822 290,822 285,834 55,834" fill="#fcfcf6" fillOpacity="0.45" />
            <path d="M 1340 760 H 1396 L 1384 816" stroke="#ff6b35" strokeOpacity="0.55" strokeWidth="2.5" />
          </g>
        </svg>

        <div
          ref={heroContentRef}
          className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col items-start justify-center px-4 pb-12 pt-24 sm:px-6 sm:pt-28 md:pt-24 lg:px-8 will-change-transform"
        >
          <h1 className="font-heading max-w-2xl text-5xl font-bold leading-[1.02] sm:text-6xl lg:text-7xl">
            Built to move.
          </h1>
          <p className="mt-5 max-w-prose text-lg leading-relaxed text-white/90 sm:text-xl">
            Activewear and sportswear made for daily training, running, and match days.
          </p>
          <Link
            ref={ctaRef}
            to="/products"
            className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 bg-atomic-tangerine-300 px-6 py-3 font-semibold text-white transition-colors duration-150 hover:bg-atomic-tangerine-400 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
          >
            <ShoppingBagIcon className="h-5 w-5 shrink-0" />
            Shop sportswear
            <ArrowRightIcon className="h-4 w-4 shrink-0 text-white" />
          </Link>
        </div>

        <div className="relative z-10 flex justify-center pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-8">
          <a
            ref={scrollLinkRef}
            href="#collection"
            aria-label="Scroll down to collection"
            data-gsap-motion=""
            className="inline-flex flex-col items-center gap-2 px-3 py-2 text-white transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
          >
            <MouseIcon className="h-5 w-5 text-white" />
            <span className="font-accent text-xs uppercase tracking-[0.22em]">Scroll down</span>
            <svg
              ref={scrollArrowRef}
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="h-5 w-5 text-white"
            >
              <path
                d="M10 3.5v12m0 0-5-5m5 5 5-5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>
        </div>
      </section>

      <BrandAbstract />

      <div
        className="mx-auto w-full max-w-7xl space-y-12 px-4 py-12 sm:space-y-16 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
      >
        {state.loading && <Loading label="Loading the collection..." />}
        {!state.loading && state.error && <ErrorState message={state.error} onRetry={retryStore} />}

        {!state.loading && !state.error && (
          <>
            {data.categories.length > 0 && (
              <section aria-labelledby="categories-heading">
                <div className="mb-5 flex items-end justify-between gap-4">
                  <h2 id="categories-heading" className="font-heading text-xl font-semibold text-ink sm:text-2xl">Shop by category</h2>
                  <Link to="/products" className="shrink-0 text-sm font-semibold text-primary hover:underline">All products</Link>
                </div>
                <div ref={categoriesGridRef} className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5">
                  {data.categories.map((category) => (
                    <Link
                      key={category.id}
                      to={`/products?category=${encodeURIComponent(category.slug)}`}
                      data-category-card=""
                      data-gsap-motion=""
                      className="group min-w-0"
                    >
                      {category.image ? (
                        <div className="aspect-[4/3] overflow-hidden bg-page">
                          <ProductImage
                            src={category.image}
                            alt={category.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="aspect-[4/3] border border-line bg-surface" aria-hidden="true" />
                      )}
                      <span className="mt-2 block font-heading text-base font-semibold text-ink transition-colors group-hover:text-primary">{category.name}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section aria-labelledby="featured-heading">
              <div className="mb-5 flex items-end justify-between gap-4">
                <h2 id="featured-heading" className="font-heading text-xl font-semibold text-ink sm:text-2xl">Featured</h2>
                <Link to="/products?featured=true" className="shrink-0 text-sm font-semibold text-primary hover:underline">View all</Link>
              </div>
              {data.featured.length ? (
                <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
                  {data.featured.map((product) => <ProductCard key={product.id} product={product} />)}
                </div>
              ) : (
                <EmptyState title="No featured products" description="Browse all products to see what is available." action={<Link to="/products" className="font-semibold text-primary hover:underline">Shop all products</Link>} />
              )}
            </section>

            <section aria-labelledby="arrivals-heading">
              <div className="mb-5 flex items-end justify-between gap-4">
                <h2 id="arrivals-heading" className="font-heading text-xl font-semibold text-ink sm:text-2xl">New arrivals</h2>
                <Link to="/products" className="shrink-0 text-sm font-semibold text-primary hover:underline">View all</Link>
              </div>
              {data.latest.length ? (
                <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
                  {data.latest.map((product) => <ProductCard key={product.id} product={product} />)}
                </div>
              ) : (
                <EmptyState title="No products yet" description="The collection will appear here when products are available." />
              )}
            </section>
          </>
        )}
      </div>
    </div>
  )
}
