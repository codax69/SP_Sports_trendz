import { useCallback, useEffect, useRef, useState } from 'react'

import { Link } from 'react-router-dom'

import heroJacketCutout from '../assets/hero-jacket-cutout.png'
import accessoriesPoster from '../assets/poster/accessories.jpg'
import outerwearPoster from '../assets/poster/outerwear.jpg'
import shortsPoster from '../assets/poster/shorts.jpg'
import trackPantsPoster from '../assets/poster/track-pants.jpg'
import tshirtsPoster from '../assets/poster/t-shirts.jpg'
import { api, extractError } from '../api/client'
import { ArrowRightIcon } from '../components/Icons'
import Loading from '../components/Loading'
import ProductImage from '../components/ProductImage'
import { EmptyState, ErrorState } from '../components/StateViews'
import { useGsapButton } from '../hooks/useGsapButton'
import { usePageTitle } from '../hooks/usePageTitle'
import {
  Flip,
  gsap,
  prefersReducedMotion,
  ScrollTrigger,
  SplitText,
  useGSAP,
} from '../lib/gsap'
import { formatPrice, getImageUrl } from '../utils/format'

const CATEGORY_POSTER_IMAGES = {
  't-shirts': tshirtsPoster,
  outerwear: outerwearPoster,
  shorts: shortsPoster,
  'track-pants': trackPantsPoster,
  accessories: accessoriesPoster,
}

const initialData = { categories: [], featured: [], latest: [] }

function formatDropDate(iso) {
  if (!iso) return 'New drop'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'New drop'
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function Home() {
  usePageTitle('Home')
  const [data, setData] = useState(initialData)
  const [state, setState] = useState({ loading: true, error: null })
  const [requestKey, setRequestKey] = useState(0)
  const [activeCategory, setActiveCategory] = useState(0)

  const pageRef = useRef(null)
  const heroRef = useRef(null)
  const heroTextWrapRef = useRef(null)
  const heroHeadlineRef = useRef(null)
  const heroCutoutWrapRef = useRef(null)
  const heroCutoutRef = useRef(null)
  const heroCtaRef = useGsapButton({ magnetic: true, maxOffset: 4, hoverScale: 1.03 })

  const categoriesSectionRef = useRef(null)
  const categoriesRowRef = useRef(null)
  const categoryPanelsRef = useRef([])
  const activeCategoryRef = useRef(0)
  const flipStateRef = useRef(null)
  const categoryTitleRefs = useRef([])
  const categoryImgRefs = useRef([])

  const arrivalsSectionRef = useRef(null)
  const arrivalsViewportRef = useRef(null)
  const arrivalsTrackRef = useRef(null)

  const dropsSectionRef = useRef(null)
  const dropCardRefs = useRef([])
  const dropImgRefs = useRef([])

  const refreshTimerRef = useRef(null)

  const scheduleScrollRefresh = useCallback(() => {
    if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current)
    refreshTimerRef.current = window.setTimeout(() => {
      ScrollTrigger.refresh()
    }, 80)
  }, [])

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current)
    }
  }, [])

  const selectCategory = useCallback((nextIndex, animate = true) => {
    if (nextIndex === activeCategoryRef.current) return
    const panels = categoryPanelsRef.current.filter(Boolean)
    const isDesktop =
      typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches

    if (animate && isDesktop && !prefersReducedMotion() && panels.length) {
      flipStateRef.current = Flip.getState(panels)
    } else {
      flipStateRef.current = null
    }
    activeCategoryRef.current = nextIndex
    setActiveCategory(nextIndex)
  }, [])

  // Fetch live catalog data (categories, featured drops, newest 8 arrivals)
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
          latest: latest.data.results.slice(0, 8),
        })
        activeCategoryRef.current = 0
        setActiveCategory(0)
        setState({ loading: false, error: null })
      })
      .catch((error) => {
        if (active) setState({ loading: false, error: extractError(error) })
      })
    return () => {
      active = false
    }
  }, [requestKey])

  // Refresh ScrollTrigger after async catalog data renders and fonts finish loading
  useEffect(() => {
    if (state.loading) return
    scheduleScrollRefresh()
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => scheduleScrollRefresh())
    }
  }, [
    state.loading,
    data.categories.length,
    data.featured.length,
    data.latest.length,
    scheduleScrollRefresh,
  ])

  // 1. HERO LOAD MOTION + 3D PARALLAX/TILT DEPTH
  useGSAP(
    (_context, contextSafe) => {
      const hero = heroRef.current
      const textWrap = heroTextWrapRef.current
      const headline = heroHeadlineRef.current
      const cutoutWrap = heroCutoutWrapRef.current
      const cutout = heroCutoutRef.current
      if (!hero || !headline) return

      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const split = SplitText.create(headline, {
          type: 'lines',
          mask: 'lines',
          autoSplit: true,
          onSplit(self) {
            const tl = gsap.timeline()
            tl.from(self.lines, {
              yPercent: 110,
              duration: 1,
              stagger: 0.08,
              ease: 'expo.out',
            })
            if (cutout) {
              tl.fromTo(
                cutout,
                { scale: 1.15 },
                { scale: 1, duration: 0.9, ease: 'expo.out' },
                '-=0.55',
              )
            }
            return tl
          },
        })

        // Layered scroll parallax between background extruded text and foreground cutout
        if (textWrap) {
          gsap.to(textWrap, {
            yPercent: -6,
            ease: 'none',
            scrollTrigger: {
              trigger: hero,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          })
        }

        if (cutoutWrap) {
          gsap.to(cutoutWrap, {
            yPercent: -14,
            rotation: -2,
            scale: 1.04,
            ease: 'none',
            scrollTrigger: {
              trigger: hero,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          })
        }

        return () => split.revert()
      })

      // Subtle 3D tilt tracking on hero mouse movement
      const onPointerMove = contextSafe((event) => {
        if (!cutout || event.pointerType !== 'mouse' || prefersReducedMotion()) return
        const rect = hero.getBoundingClientRect()
        const nx = (event.clientX - rect.left) / rect.width - 0.5
        const ny = (event.clientY - rect.top) / rect.height - 0.5
        gsap.to(cutout, {
          rotationY: nx * 14,
          rotationX: -ny * 10,
          transformPerspective: 1000,
          duration: 0.5,
          ease: 'power2.out',
          overwrite: 'auto',
        })
      })

      const onPointerLeave = contextSafe(() => {
        if (!cutout || prefersReducedMotion()) return
        gsap.to(cutout, {
          rotationY: 0,
          rotationX: 0,
          duration: 0.65,
          ease: 'power3.out',
          overwrite: 'auto',
        })
      })

      hero.addEventListener('pointermove', onPointerMove)
      hero.addEventListener('pointerleave', onPointerLeave)

      return () => {
        hero.removeEventListener('pointermove', onPointerMove)
        hero.removeEventListener('pointerleave', onPointerLeave)
        mm.revert()
      }
    },
    { scope: heroRef },
  )

  // 2. CATEGORIES: Animate panel width transitions via GSAP Flip + mask-slide active title + drift photo
  useGSAP(
    () => {
      const pendingState = flipStateRef.current
      const activeTitle = categoryTitleRefs.current[activeCategory]
      const activeImg = categoryImgRefs.current[activeCategory]

      if (pendingState) {
        flipStateRef.current = null
        Flip.from(pendingState, {
          duration: 0.55,
          ease: 'power3.out',
          nested: true,
          overwrite: 'auto',
        })
      }

      if (prefersReducedMotion()) return

      if (activeTitle) {
        gsap.fromTo(
          activeTitle,
          { yPercent: 105 },
          { yPercent: 0, duration: 0.55, ease: 'expo.out', overwrite: 'auto' },
        )
      }
      if (activeImg) {
        gsap.fromTo(
          activeImg,
          { scale: 1.07 },
          { scale: 1.0, duration: 0.75, ease: 'power3.out', overwrite: 'auto' },
        )
      }
    },
    {
      scope: categoriesSectionRef,
      dependencies: [activeCategory, state.loading, data.categories.length],
    },
  )

  // 2b. CATEGORIES PIN (Desktop >= 768px): Scroll progress steps active panel + subtle image drift
  useGSAP(
    () => {
      if (state.loading || state.error || data.categories.length < 2) return
      const section = categoriesSectionRef.current
      if (!section) return

      const mm = gsap.matchMedia()
      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        const count = data.categories.length
        const trigger = ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          end: () => `+=${count * 52}%`,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate(self) {
            const idx = Math.min(count - 1, Math.floor(self.progress * count))
            if (idx !== activeCategoryRef.current) {
              selectCategory(idx, true)
            }
            const img = categoryImgRefs.current[idx]
            if (img) {
              const localProgress = self.progress * count - idx
              gsap.set(img, {
                xPercent: (localProgress - 0.5) * 4,
              })
            }
          },
        })

        return () => trigger.kill()
      })

      return () => mm.revert()
    },
    {
      scope: pageRef,
      dependencies: [state.loading, state.error, data.categories.length, selectCategory],
    },
  )

  // 3. NEW ARRIVALS (Desktop >= 768px): Pin + horizontal rail scrub: 1 + clip-path inset reveal
  useGSAP(
    () => {
      if (state.loading || state.error || !data.latest.length) return
      const section = arrivalsSectionRef.current
      const viewport = arrivalsViewportRef.current
      const track = arrivalsTrackRef.current
      if (!section || !viewport || !track) return

      const mm = gsap.matchMedia()
      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        const getScrollDistance = () =>
          Math.max(0, track.scrollWidth - viewport.clientWidth)

        const scrollTween = gsap.to(track, {
          x: () => -getScrollDistance(),
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${Math.max(getScrollDistance(), window.innerHeight * 0.6)}`,
            pin: true,
            scrub: 1,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        })

        const imageFrames = track.querySelectorAll('[data-rail-clip]')
        imageFrames.forEach((frame, index) => {
          gsap.fromTo(
            frame,
            { clipPath: 'inset(100% 0% 0% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              ease: 'power2.out',
              scrollTrigger: index < 2
                ? {
                    trigger: section,
                    start: 'top 72%',
                    end: 'top 15%',
                    scrub: 0.6,
                  }
                : {
                    trigger: frame,
                    containerAnimation: scrollTween,
                    start: 'left 96%',
                    end: 'left 62%',
                    scrub: 0.6,
                  },
            },
          )
        })

        return () => {
          scrollTween.scrollTrigger?.kill()
          scrollTween.kill()
          gsap.set(track, { clearProps: 'transform' })
          gsap.set(imageFrames, { clearProps: 'clipPath' })
        }
      })

      return () => mm.revert()
    },
    {
      scope: pageRef,
      dependencies: [state.loading, state.error, data.latest.length],
    },
  )

  // 4. FEATURED DROPS (Desktop >= 768px): Sticky stacking cards scale -> 0.92 + inner photo parallax
  useGSAP(
    () => {
      if (state.loading || state.error || !data.featured.length) return
      const section = dropsSectionRef.current
      if (!section) return

      const mm = gsap.matchMedia()
      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        const cards = dropCardRefs.current.filter(Boolean)
        const imgs = dropImgRefs.current.filter(Boolean)

        cards.forEach((card, index) => {
          const nextCard = cards[index + 1]
          if (nextCard) {
            gsap.to(card, {
              scale: 0.92,
              y: -14,
              rotationX: -3,
              transformPerspective: 1400,
              transformOrigin: 'top center',
              ease: 'none',
              scrollTrigger: {
                trigger: nextCard,
                start: 'top 88%',
                end: 'top 18%',
                scrub: true,
              },
            })
          }
        })

        imgs.forEach((img, index) => {
          const card = cards[index]
          if (!card) return
          gsap.fromTo(
            img,
            { yPercent: -6, scale: 1.12 },
            {
              yPercent: 6,
              scale: 1.12,
              ease: 'none',
              scrollTrigger: {
                trigger: card,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            },
          )
        })
      })

      return () => mm.revert()
    },
    {
      scope: pageRef,
      dependencies: [state.loading, state.error, data.featured.length],
    },
  )

  const retryStore = () => {
    setState({ loading: true, error: null })
    setRequestKey((value) => value + 1)
  }

  return (
    <div ref={pageRef}>
      {/* =================================================================
          1. HERO — Giant display headline on cobalt + overlapping cutout
          ================================================================= */}
      <section
        ref={heroRef}
        aria-label="SP Sports Trendz hero"
        className="poster-stage-3d relative isolate flex min-h-dvh w-full items-center overflow-x-clip bg-cobalt pt-28 pb-12 text-chalk sm:pt-32 lg:pb-16"
      >
        <div className="mx-auto grid w-full max-w-7xl grid-cols-12 items-center gap-y-8 px-4 sm:px-6 lg:px-8">
          <div className="relative col-span-12 lg:col-span-9">
            <div ref={heroTextWrapRef} className="relative z-0 will-change-transform">
              <h1
                ref={heroHeadlineRef}
                className="poster-display poster-3d-text uppercase text-chalk"
              >
                Wear
                <br />
                your
                <br />
                strength
              </h1>
            </div>

            {/* One isolated product cutout overlapping the giant headline letters */}
            <div
              ref={heroCutoutWrapRef}
              className="pointer-events-none relative z-10 -mt-16 ml-auto w-[62%] max-w-[340px] sm:-mt-28 sm:w-[46%] sm:max-w-[400px] lg:absolute lg:-right-28 lg:top-1/2 lg:mt-0 lg:w-[460px] lg:max-w-none lg:-translate-y-1/2 xl:-right-40 xl:w-[520px] will-change-transform"
            >
              <img
                ref={heroCutoutRef}
                src={heroJacketCutout}
                alt="Colorblock technical windbreaker jacket in cobalt, hot pink, butter yellow, and deep ink"
                loading="eager"
                decoding="async"
                fetchPriority="high"
                onLoad={scheduleScrollRefresh}
                className="poster-cutout-shadow h-auto w-full object-contain will-change-transform"
              />
            </div>

            <div className="relative z-20 mt-6 lg:mt-10">
              <Link
                ref={heroCtaRef}
                to="/products"
                className="poster-btn-3d inline-flex min-h-14 items-center gap-3 border-2 border-ink bg-pink px-7 py-3.5 text-base font-semibold text-ink hover:bg-butter focus-visible:outline-chalk motion-reduce:transition-none"
              >
                <span>Shop new arrivals</span>
                <ArrowRightIcon className="h-5 w-5 shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Loading / error fallback for live catalog sections */}
      {state.loading && (
        <div className="bg-chalk">
          <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <Loading variant="grid" count={4} label="Loading drops..." />
          </div>
        </div>
      )}

      {!state.loading && state.error && (
        <div className="bg-chalk">
          <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <ErrorState message={state.error} onRetry={retryStore} />
          </div>
        </div>
      )}

      {!state.loading && !state.error && (
        <>
          {/* =================================================================
              2. CATEGORIES — Full-height Flip accordion panels on cobalt
              ================================================================= */}
          {data.categories.length > 0 && (
            <section
              ref={categoriesSectionRef}
              aria-labelledby="categories-heading"
              className="border-t-2 border-ink bg-cobalt text-chalk md:flex md:h-dvh md:flex-col md:justify-center md:overflow-hidden"
            >
              <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-12 sm:px-6 md:max-h-[88dvh] md:py-8 lg:px-8">
                <div className="mb-6 grid grid-cols-12 items-end gap-4 border-b-2 border-ink pb-4">
                  <h2
                    id="categories-heading"
                    className="poster-heading-3d col-span-12 font-heading text-5xl font-black uppercase leading-[0.88] text-chalk sm:text-6xl md:col-span-8"
                  >
                    Categories
                  </h2>
                  <p className="col-span-12 text-base text-chalk/85 md:col-span-4 md:text-right">
                    Scroll, click, or tab through each collection.
                  </p>
                </div>

                {/* Desktop >= 768px: side-by-side full-height expanding panels */}
                <div
                  ref={categoriesRowRef}
                  className="poster-card-3d-lg hidden min-h-0 flex-1 border-2 border-ink bg-ink md:flex"
                >
                  {data.categories.map((category, index) => {
                    const isActive = index === activeCategory
                    const panelImage =
                      CATEGORY_POSTER_IMAGES[category.slug] || category.image

                    return (
                      <div
                        key={category.id}
                        ref={(el) => {
                          categoryPanelsRef.current[index] = el
                        }}
                        data-flip-id={`cat-panel-${category.id}`}
                        className={`relative flex min-w-0 overflow-hidden bg-cobalt transition-colors ${
                          index > 0 ? 'border-l-2 border-ink' : ''
                        } ${isActive ? 'flex-[5]' : 'w-16 flex-[0_0_4rem] lg:w-20 lg:flex-[0_0_5rem]'}`}
                      >
                        {isActive ? (
                          <div className="relative h-full w-full overflow-hidden bg-ink">
                            <img
                              ref={(el) => {
                                categoryImgRefs.current[index] = el
                              }}
                              src={panelImage}
                              alt={category.name}
                              onLoad={scheduleScrollRefresh}
                              className="h-full w-full object-cover object-center will-change-transform"
                            />
                            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 border-t-2 border-ink bg-ink px-6 py-5 text-chalk">
                              <div className="overflow-hidden">
                                <h3
                                  ref={(el) => {
                                    categoryTitleRefs.current[index] = el
                                  }}
                                  className="font-heading text-4xl font-black uppercase leading-[0.88] text-chalk lg:text-6xl"
                                >
                                  {category.name}
                                </h3>
                              </div>
                              <Link
                                to={`/products?category=${encodeURIComponent(category.slug)}`}
                                className="poster-btn-3d inline-flex min-h-11 shrink-0 items-center gap-2 border-2 border-chalk bg-pink px-5 py-2.5 text-sm font-semibold text-ink hover:bg-butter focus-visible:outline-chalk"
                              >
                                <span>Shop</span>
                                <ArrowRightIcon className="h-4 w-4 shrink-0" />
                              </Link>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => selectCategory(index, true)}
                            onFocus={() => selectCategory(index, true)}
                            aria-expanded="false"
                            aria-label={`Open ${category.name} category`}
                            className="poster-panel-inset flex h-full w-full flex-col items-center justify-between bg-cobalt px-2 py-6 text-chalk transition-colors hover:bg-pink hover:text-ink focus-visible:bg-pink focus-visible:text-ink focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-ink"
                          >
                            <span className="font-body text-sm font-semibold tabular-nums">
                              0{index + 1}
                            </span>
                            <span className="vertical-panel-label font-heading text-3xl font-black uppercase tracking-[0.02em] leading-none lg:text-4xl">
                              {category.name}
                            </span>
                            <span className="h-2.5 w-2.5 bg-butter" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>

                {/* Mobile < 768px: stacked editorial cards without pinning */}
                <div className="grid grid-cols-1 gap-4 md:hidden">
                  {data.categories.map((category, index) => {
                    const panelImage =
                      CATEGORY_POSTER_IMAGES[category.slug] || category.image

                    return (
                      <Link
                        key={category.id}
                        to={`/products?category=${encodeURIComponent(category.slug)}`}
                        className="poster-card-3d group flex flex-col overflow-hidden border-2 border-ink bg-ink text-chalk focus-visible:outline-pink"
                      >
                        <div className="aspect-[4/3] overflow-hidden bg-cobalt">
                          <img
                            src={panelImage}
                            alt={category.name}
                            onLoad={scheduleScrollRefresh}
                            className="h-full w-full object-cover object-center"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-3 border-t-2 border-ink bg-ink px-4 py-4">
                          <div className="flex items-baseline gap-2.5">
                            <span className="text-sm font-semibold text-butter tabular-nums">
                              0{index + 1}
                            </span>
                            <span className="font-heading text-3xl font-black uppercase leading-none text-chalk">
                              {category.name}
                            </span>
                          </div>
                          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center border-2 border-chalk bg-pink text-ink">
                            <ArrowRightIcon className="h-4 w-4" />
                          </span>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            </section>
          )}

          {/* =================================================================
              3. NEW ARRIVALS — Pinned horizontal product rail on chalk
              ================================================================= */}
          <section
            ref={arrivalsSectionRef}
            aria-labelledby="arrivals-heading"
            className="border-t-2 border-ink bg-chalk text-ink md:flex md:min-h-dvh md:flex-col md:justify-center md:overflow-hidden"
          >
            <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 md:py-10 lg:px-8">
              <div className="mb-8 grid grid-cols-12 items-end gap-4 border-b-2 border-ink pb-4">
                <h2
                  id="arrivals-heading"
                  className="col-span-12 font-heading text-5xl font-black uppercase leading-[0.88] text-ink sm:text-7xl md:col-span-8"
                >
                  New arrivals
                </h2>
                <div className="col-span-12 md:col-span-4 md:text-right">
                  <Link
                    to="/products"
                    className="inline-flex items-center gap-2 text-base font-semibold text-cobalt underline-offset-4 hover:underline focus-visible:outline-pink"
                  >
                    <span>Shop all products</span>
                    <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {data.latest.length ? (
                <div
                  ref={arrivalsViewportRef}
                  className="overflow-x-auto pb-4 snap-x snap-mandatory md:overflow-hidden md:pb-0 md:snap-none"
                >
                  <div
                    ref={arrivalsTrackRef}
                    className="flex w-max items-end gap-5 pr-3 pb-3 will-change-transform md:gap-7"
                  >
                    {data.latest.map((product, index) => {
                      const isTall = index % 2 === 0
                      return (
                        <article
                          key={product.id}
                          className={`group shrink-0 snap-start ${
                            isTall
                              ? 'w-[70vw] sm:w-[300px] md:w-[320px] lg:w-[350px]'
                              : 'w-[64vw] sm:w-[260px] md:w-[270px] lg:w-[295px]'
                          }`}
                        >
                          <Link
                            to={`/products/${product.slug}`}
                            className="block focus-visible:outline-pink"
                          >
                            <div
                              data-rail-clip=""
                              className={`poster-card-3d overflow-hidden border-2 border-ink bg-white ${
                                isTall ? 'aspect-[3/4]' : 'aspect-square'
                              }`}
                            >
                              <ProductImage
                                src={product.image}
                                alt={product.name}
                                onLoad={scheduleScrollRefresh}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="mt-3 flex items-baseline justify-between gap-3 border-b-2 border-ink pb-2.5">
                              <h3 className="min-w-0 truncate font-body text-base font-semibold text-ink group-hover:text-cobalt">
                                {product.name}
                              </h3>
                              <span className="shrink-0 font-body text-base font-semibold text-ink tabular-nums">
                                {formatPrice(product.price)}
                              </span>
                            </div>
                          </Link>
                        </article>
                      )
                    })}
                  </div>
                </div>
              ) : (
                <EmptyState
                  title="No products yet"
                  description="New releases will appear here when added."
                />
              )}
            </div>
          </section>

          {/* =================================================================
              4. FEATURED DROPS — Full-width stacking cards on butter
              ================================================================= */}
          <section
            ref={dropsSectionRef}
            aria-labelledby="drops-heading"
            className="border-t-2 border-ink bg-butter py-16 text-ink sm:py-24"
          >
            <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-10 grid grid-cols-12 items-end gap-4 border-b-2 border-ink pb-4">
                <h2
                  id="drops-heading"
                  className="col-span-12 font-heading text-5xl font-black uppercase leading-[0.88] text-ink sm:text-7xl md:col-span-8"
                >
                  Featured drops
                </h2>
                <p className="col-span-12 text-base font-semibold text-ink md:col-span-4 md:text-right">
                  Limited seasonal releases.
                </p>
              </div>

              {data.featured.length ? (
                <div className="poster-stage-3d flex flex-col gap-8 md:gap-14 md:pb-12">
                  {data.featured.map((drop, index) => (
                    <article
                      key={drop.id}
                      ref={(el) => {
                        dropCardRefs.current[index] = el
                      }}
                      className="poster-card-3d-lg grid grid-cols-12 overflow-hidden border-2 border-ink bg-chalk will-change-transform md:sticky md:top-24"
                    >
                      <div className="relative col-span-12 aspect-[4/3] overflow-hidden border-b-2 border-ink bg-ink md:col-span-7 md:aspect-[16/11] md:border-b-0 md:border-r-2">
                        <img
                          ref={(el) => {
                            dropImgRefs.current[index] = el
                          }}
                          src={getImageUrl(drop.image)}
                          alt={drop.name}
                          onLoad={scheduleScrollRefresh}
                          className="h-full w-full object-cover will-change-transform"
                        />
                      </div>

                      <div className="col-span-12 flex flex-col justify-between gap-6 p-6 sm:p-8 md:col-span-5 lg:p-10">
                        <div>
                          <div className="flex items-center justify-between gap-4 border-b-2 border-ink pb-3 text-sm font-semibold">
                            <span className="tabular-nums">Drop 0{index + 1}</span>
                            <time dateTime={drop.created_at || undefined}>
                              {formatDropDate(drop.created_at)}
                            </time>
                          </div>

                          <h3 className="mt-6 font-heading text-4xl font-black uppercase leading-[0.9] text-ink sm:text-5xl lg:text-6xl">
                            {drop.name}
                          </h3>

                          <p className="mt-4 text-lg font-semibold text-ink tabular-nums">
                            {formatPrice(drop.price)}
                          </p>
                        </div>

                        <div>
                          <Link
                            to={`/products/${drop.slug}`}
                            className="poster-btn-3d inline-flex min-h-12 w-fit items-center gap-3 border-2 border-ink bg-pink px-6 py-3 text-base font-semibold text-ink hover:bg-cobalt hover:text-chalk focus-visible:outline-cobalt"
                          >
                            <span>Shop drop</span>
                            <ArrowRightIcon className="h-5 w-5 shrink-0" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No featured drops"
                  description="Browse all products to see current releases."
                  action={
                    <Link
                      to="/products"
                      className="inline-flex min-h-11 items-center border-2 border-ink bg-pink px-5 py-2.5 text-sm font-semibold text-ink"
                    >
                      Shop all products
                    </Link>
                  }
                />
              )}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
