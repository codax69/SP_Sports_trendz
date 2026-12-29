---
name: project-frontend-design
description: Design and build UI for the React, Vite and Tailwind CSS v4 app in frontend/. Use this for any new or restyled page, component, form, layout or piece of interface copy in this project, including small visual fixes, even if the request does not mention design.
---

# Project frontend design

Make the app feel like one product. These rules apply to everything in `frontend/`. Where general design advice disagrees with them, these rules win.

## 1. Read first

Before designing, open:

- `src/index.css` for the existing theme tokens
- `src/components/` for components to reuse or extend
- the target page and its hooks, routes and Redux slices

Work out from the code what the product sells or does, who uses the page, and the page's main job. Ask the user only if the code does not answer this.

## 2. Plan briefly

State the plan in a few lines before writing code:

- the main action on the page
- layout at mobile and desktop widths
- components reused, extended or new
- loading, empty, success and error states

Then check the plan against section 8. Change anything that looks like a generic template.

## 3. Theme

Existing tokens in `src/index.css` come first. Use the values below only to fill gaps, and never create a second set of names for the same job.

```css
/* The font import goes above the Tailwind import. */
@import url("https://fonts.googleapis.com/css2?family=Exo:wght@600;700&family=Mukta+Vaani:wght@400;500;700&family=Telex&display=swap");
@import "tailwindcss";

@theme {
  --font-heading: "Exo", sans-serif;
  --font-body: "Mukta Vaani", sans-serif;
  --font-accent: "Telex", sans-serif;

  --color-page: #f7f8fa;
  --color-surface: #ffffff;
  --color-ink: #17202a;
  --color-muted: #52606d;
  --color-primary: #1f4e79;
  --color-primary-hover: #173b5c;
  --color-line: #d5dbe1;          /* decorative dividers */
  --color-control-line: #6b7785;  /* input and button borders */
  --color-danger: #b42318;
  --color-success: #1e6b45;

  --radius-control: 0.375rem;
  --radius-panel: 0.5rem;
}
```

## 4. Type and spacing

| Role | Classes |
|---|---|
| Page heading | `font-heading text-3xl font-bold` |
| Section heading | `font-heading text-xl font-semibold` |
| Card heading | `font-heading text-lg font-semibold` |
| Body | `font-body text-base leading-relaxed` |
| UI accent (sparingly) | `font-accent text-sm` |

- Headings use three words or fewer.
- Use sentence case. Keep body lines under about 70 characters (`max-w-prose`).
- Left-align text and forms.
- Space with `gap-2` inside a group, `gap-4` between fields, `gap-8` between sections.
- Use `p-4` on mobile and `p-6` on larger screens for panels.

## 5. Components

- Extend a shared component with a clear prop such as `variant` or `size` before making a new one.
- Keep repeated class strings in the component, not in pages.
- Controls use `rounded-control`. Panels use `rounded-panel`.
- Use a panel only when content needs a boundary. Spacing and headings can group the rest.
- Use `<button>` for actions, links for navigation, and `<main>`, `<nav>`, `<section>`, `<table>` and `<label>` where they fit.

Button baseline:

```jsx
className="rounded-control px-4 py-2 font-medium transition-[background-color,transform]
  duration-150 focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-primary active:translate-y-px
  disabled:cursor-not-allowed disabled:opacity-60
  motion-reduce:transition-none motion-reduce:active:translate-y-0"
```

A loading button is disabled, sets `aria-busy`, and changes its label (for example, "Saving your changes").

## 6. States and copy

| State | Show |
|---|---|
| Loading | What is loading, without shifting the layout |
| Empty | Why nothing is there and what to do next |
| Success | What happened, only after the request succeeds |
| Error | What failed and how to retry, with `role="alert"` |

- Name actions plainly, such as "Save changes".
- Keep an action's wording the same from button to confirmation.
- In marketing copy, avoid the words "real" and "quiet".
- Do not write two-word sentences or invent statistics.

## 7. Code and safety

- Use the existing API client, Redux Toolkit store, routing and formatting utilities.
- Treat API data, URL parameters and form values as untrusted. Do not use `dangerouslySetInnerHTML` without a reviewed sanitization plan.
- Check URL schemes before using external values in `href` or `src`.
- Keep secrets out of frontend code and logs. Vite browser variables are public.
- Do not edit or commit local `.env` files.
- Preserve existing routes and user flows.

## 8. Do not use

- gradients, glows, dithering or sparkle icons
- pill-shaped controls, badges or labels
- cream backgrounds, Instrument Serif or italic single words in headlines
- eyebrow labels, decorative dots, decorative arrows or pulsing dots
- colored left borders as accents
- rows of exactly three icon cards, or cards around everything
- numbered sections or fade-in on scroll

## 9. Finish

1. Check the page at about 360px, 768px and 1280px wide.
2. Complete the flow with a keyboard only.
3. Check focus, contrast, labels, alt text and reduced motion.
4. Add or update focused tests for changed behavior.
5. Review for XSS, unsafe URLs, exposed secrets and token handling.
6. Run `npm run lint` and `npm run build` from `frontend/`.

Report what you checked and what you could not check.