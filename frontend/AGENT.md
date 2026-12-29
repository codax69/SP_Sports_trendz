# Frontend development guidelines

These guidelines apply to the React application in `frontend/`.

## UI and styling

- Use the existing React, Vite, and Tailwind CSS v4 setup. Prefer Tailwind utility classes for component styling; do not add another styling framework.
- Build on the shared theme in `src/index.css`. Keep colors, spacing, borders, radii, typography, and focus styles consistent across pages. Add or change shared tokens rather than introducing conflicting one-off values.
- Reuse and extend components in `src/components/` before creating a new component. Keep shared components focused, configurable through clear props, and consistent in their visual states.
- Use a minimal visual style: no gradient colors or pill-shaped controls/badges. Keep padding, border width/color, corner radius, and spacing consistent for similar controls, cards, forms, and page sections. Avoid repeated style strings and unnecessary arbitrary values.
- Keep page, section, and card headings meaningful and no longer than three words.
- Use semantic HTML elements in JSX instead of generic containers when a suitable element exists. Use `<button>` for actions and links for navigation.
- Use existing icons from `src/components/Icons.jsx` or `src/components/ShoppingBagIcon.jsx` when they clarify an action or status. Keep decorative icons to a minimum, hide redundant icons from assistive technology, and give icon-only controls an accessible name.
- Use Google Fonts Exo for headings, Mukta Vaani for body text, and Telex sparingly for UI accents. Import fonts once in the global stylesheet and keep typography consistent.
- Add subtle, brief button micro-interactions for state changes such as hover, focus, pressed, loading, and disabled. Keep state changes clear, preserve visible focus, and respect reduced-motion preferences.
- Make layouts responsive and preserve keyboard navigation, sufficient contrast, and descriptive labels and alternative text.
- Keep page-specific behavior in the relevant page or hook; keep shared presentation and layout in reusable components.

## Avoid these patterns

- Do not add decorative arrows to every button; use an arrow only when it communicates a meaningful action or direction.
- Avoid decorative dots between words, eyebrow overuse, sparkle icons, blurry glows behind hero content, and pulsing green dots.
- Do not use cream backgrounds, Instrument Serif, italicized single words in headlines, or pill-shaped labels above headlines.
- Do not use colored left borders as a default accent, arrange exactly three icon cards in a row, or place every piece of content inside a card.
- Do not invent statistics or use the words “real” or “quiet” in marketing copy.
- Do not write two-word sentences, number sections, fade sections in on scroll, or use dithering effects.

## Application behavior

- Follow the existing API client, Redux Toolkit store, routing, and formatting patterns. Do not duplicate API configuration or bypass shared state and utilities without a clear reason.
- Represent loading, empty, success, and error states explicitly. Do not silently swallow failed requests or display success when an operation failed.
- Keep changes scoped to the requested behavior and preserve existing routes and user flows.

## Security and configuration

- Treat API responses, URL parameters, form values, and other external input as untrusted. Render user-provided text as text; do not use `dangerouslySetInnerHTML` unless there is a reviewed, necessary sanitization strategy.
- Never place secrets, private keys, payment credentials, or server-only configuration in frontend code. Vite variables exposed to the browser are public; use `frontend/.env.example` as the reference for supported frontend environment variable names, not as a place for real credentials.
- Do not edit local `.env` files or add them to version control. Do not log tokens, passwords, payment data, or other sensitive values.
- Before finishing, review changes for XSS risks, unsafe URL handling, exposed secrets, and unsafe handling of authentication tokens. Add or update focused tests for changed behavior and security-sensitive edge cases.

## Verification

From `frontend/`, run the relevant checks for the change:

```sh
npm run lint
npm run build
```
