import 'lenis/dist/lenis.css'

import { useEffect, useRef, useState } from 'react'

import { useLocation } from 'react-router-dom'

import Lenis from 'lenis'

import { gsap, ScrollTrigger } from '../lib/gsap'

export default function SmoothScroll({ children }) {
  const { pathname, hash } = useLocation()
  const lenisRef = useRef(null)
  const [reduceMotion, setReduceMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (event) => setReduceMotion(event.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (reduceMotion) {
      lenisRef.current = null
      return undefined
    }

    const lenis = new Lenis()
    lenisRef.current = lenis
    lenis.on('scroll', ScrollTrigger.update)

    const tick = (t) => lenis.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      lenis.off('scroll', ScrollTrigger.update)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [reduceMotion])

  useEffect(() => {
    const lenis = lenisRef.current
    if (!hash) {
      if (lenis) lenis.scrollTo(0, { immediate: true })
      else window.scrollTo(0, 0)
    } else {
      const target = document.querySelector(hash)
      if (target) {
        if (lenis) lenis.scrollTo(target, { immediate: reduceMotion })
        else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' })
      }
    }
    const frameId = window.requestAnimationFrame(() => ScrollTrigger.refresh())
    return () => window.cancelAnimationFrame(frameId)
  }, [pathname, hash, reduceMotion])

  return children
}
