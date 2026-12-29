---
name: gsap
description: >-
  Implement, update, or debug GSAP animations in frontend/ using gsap,
  @gsap/react (useGSAP), and ScrollTrigger. Use when adding or modifying
  button press/hover feedback, hover micro-interactions, scroll-linked motion,
  or GSAP timelines in React components.
---

# GSAP motion (frontend/)

Project skill for GreenSock Animation Platform (`gsap` + `@gsap/react`). Works alongside `project-frontend-design` — where visual rules disagree (no fade-in on scroll, no glows, no pulsing dots), `project-frontend-design` wins.

## 1. Shared setup

Import GSAP helpers from [gsap.js](../../../frontend/src/lib/gsap.js) instead of calling `gsap.registerPlugin(...)` inside components:

```js
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
```

`src/lib/gsap.js` registers `useGSAP` and `ScrollTrigger` once per app.

## 2. React rules (`useGSAP` + `contextSafe`)

- Always scope selectors with `{ scope: containerRef }` or pass DOM refs directly. Never use unscoped global selectors (`.btn`, `section`).
- Always wrap event-handler tweens (`onMouseEnter`, `onMouseLeave`, `onPointerMove`, `onPointerDown`, `onClick`) in `contextSafe()` so tweens revert cleanly on unmount.
- Prefer GPU-composited transform aliases (`x`, `y`, `xPercent`, `yPercent`, `scale`, `rotation`) and `autoAlpha` over layout properties (`top`, `left`, `width`, `height`, `margin`).
- Do **not** combine CSS `transition-transform` / `hover:scale-*` / `active:translate-y-*` with GSAP transform tweens on the same element. Let CSS handle colors/borders; let GSAP own transforms.
- Use `overwrite: 'auto'` on interactive hover/press tweens so rapid pointer enter/leave never stalls or fights.

```jsx
const ref = useRef(null)

useGSAP((_context, contextSafe) => {
  const el = ref.current
  if (!el) return

  const onEnter = contextSafe(() => {
    gsap.to(el, { y: -2, scale: 1.02, duration: 0.2, ease: 'power2.out', overwrite: 'auto' })
  })

  el.addEventListener('pointerenter', onEnter)
  return () => el.removeEventListener('pointerenter', onEnter)
}, { scope: ref })
```

Bind listeners inside `useGSAP` (not by passing ref-reading closures to `contextSafe` during render) so `eslint-plugin-react-hooks` v7 `react-hooks/refs` stays clean.

## 3. Reduced motion (`gsap.matchMedia`)

Always respect `prefers-reduced-motion: reduce`:

- For scroll-linked or entrance animations inside `useGSAP`, gate motion with `gsap.matchMedia()`:

```js
const mm = gsap.matchMedia()
mm.add('(prefers-reduced-motion: no-preference)', () => {
  gsap.to(target, {
    yPercent: 12,
    ease: 'none',
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: true },
  })
})
```

- For pointer/button handlers (`contextSafe`), short-circuit early when `window.matchMedia('(prefers-reduced-motion: reduce)').matches` is true.

## 4. ScrollTrigger rules

- Use `scrub` for continuous scroll-linked progress or `toggleActions` for discrete play/reverse — never both on the same trigger.
- Use `ease: 'none'` on scrubbed scroll tweens so motion tracks scrollbar position linearly.
- Call `ScrollTrigger.refresh()` after async layout changes (such as catalog API loads that change page height) when triggers sit below dynamic content.
- Keep scroll motion subtle and restrained: no fade-in-on-scroll reveals, no scroll-jacking, and no blocking above-the-fold legibility.

## 5. Verification

From `frontend/`:
1. Run `npm run lint` and `npm run build`.
2. Confirm in browser: button hover/press responds smoothly without jitter, scroll-linked motion scrubs cleanly, keyboard focus outlines stay visible, and `prefers-reduced-motion: reduce` disables transforms.
