# SP Sports Trendz — UI/UX design context

Use this document as the visual and interaction brief when creating or revising SP Sports Trendz screens in Stitch. Design a real sportswear storefront that feels athletic, confident, and easy to shop. Keep the existing brand identity and page patterns consistent across desktop and mobile.

## Brand and product

SP Sports Trendz sells activewear, sportswear, and training gear for gym workouts, running, strength training, and everyday wear. The brand voice is direct and energetic. The current home hero uses the line **“Wear your strength.”** Product photography and strong athletic typography should lead the experience; decoration supports the products instead of competing with them.

The storefront serves Indian customers. Show prices in rupees with Indian number grouping. Core customer tasks are discovering products, narrowing the catalog by fit and color, choosing an in-stock product variant, adding it to the cart, and completing delivery and payment details.

## Visual direction

- Athletic editorial design: oversized condensed-feeling display headlines, compact uppercase labels, high-contrast photography, and confident blocks of color.
- Use warm paper and light surfaces for comfortable browsing. Deep navy-black and steel blue create structure; orange is the recognizable action accent.
- Favor square or lightly squared corners, crisp borders, and clean rectangular product cards. Avoid soft, generic SaaS styling, excessive pills, heavy shadows, and gradients.
- Use flat geometric slashes and the angled SP monogram as brand details. Keep decorative art transparent over the surface beneath it so it does not dim or flatten the page background.
- Give sections clear separation with spacing, fine borders, and background changes. Keep layouts orderly and image-led.

## Color tokens

| Role | Color | Use |
| --- | --- | --- |
| Page | `#f9f9ed` | Warm off-white page background |
| Surface | `#fcfcf6` | Cards and raised content |
| Ink | `#00101c` | Main text, dark sections, outlines |
| Primary blue | `#004e89` | Links, blue feature panels, focus states |
| Deep blue | `#002f53` | Hover and darker blue surfaces |
| Supporting blue | `#1a659e` | Secondary accents and muted text |
| Beige | `#efefd0` | Warm alternate section background |
| Bright orange | `#ff6b35` | Brand accent and illustration details |
| Current CTA orange-red | `#b83100` | Existing primary button and sale badge token |

Use white text only on dark blue, ink, or orange-red surfaces. Keep body text high contrast on light surfaces. Treat color swatches as product data; do not imply a color is available when its variant has no stock.

## Typography and logo

- **Notable** for large display headings. Use uppercase, tight line height, and short editorial phrases.
- **Mukta Vaani** for body copy, form labels, navigation, and product details.
- **Telex** for compact uppercase labels, category names, breadcrumbs, and metadata.
- The logo is a geometric SP monogram with an angled orange speed bar and a stacked “SP Sports / Trendz” wordmark. Use the supplied logo component rather than re-creating or replacing it.
- Avoid long all-caps paragraphs. Use uppercase for headlines and short labels only.

## Shared shell and navigation

- A narrow announcement strip sits above the header. Current message: **Free delivery above ₹300 · Code: FREE30**. On wider screens, social icons sit at the right.
- The home header overlays the hero transparently, then switches to a light raised surface after scrolling. Inner pages use the light sticky header.
- Desktop header: logo, Home and Shop links, expandable product search, cart with item count, and sign-in/account actions.
- Mobile navigation stays thumb-friendly and uses a fixed dark bottom bar. Show Home, Shop, Cart, and account/order destinations, with an item-count badge on Cart.
- Keep the main content aligned to a centered wide container (about 1280px maximum), with consistent horizontal gutters and generous section spacing.

## Core screens

### Home

1. **Hero:** full-bleed, darkened sportswear or training photography with enough contrast for white text. Use the large headline “Wear your strength.”, one concise supporting sentence, a strong “Shop sportswear” CTA, a secondary “Browse drops” action, and a subtle scroll cue.
2. **Ticker:** a slim moving promotional or brand message band in orange. Keep it readable and pause motion on hover; respect reduced-motion settings.
3. **Categories:** photo-led cards with a dark caption strip, crisp borders, and an orange hover state. Use a responsive grid that can give the first categories more space.
4. **Featured products:** a dark ink section with light product cards and clear product names and prices.
5. **Brand story:** short copy about breathable fabrics and athletic fit with geometric SP artwork. Keep the artwork background transparent so the page surface remains visible.
6. **New arrivals:** return to the light page surface and show the latest products with a clear path to the full catalog.

### Catalog / Shop all

- Start with a high-contrast page header containing breadcrumbs, “Shop all,” and a short browsing subtitle. Use the same abstract diagonal motif as other page headers.
- Provide horizontally scrollable category tabs, result count, and sort control.
- Desktop: sticky filter column beside the product grid. Mobile: a visible Filters button opens the filter panel without hiding the product count.
- Filters include search, category, size (S, M, L, XL, XXL, plus any stocked one-size options), color (Blue, White, Red, Orange, and other colors actually in stock), dual-ended rupee price range, featured-only, and sort order.
- Show selected filters as removable chips and provide a clear-all action. Out-of-stock size and color options must be visibly unavailable and disabled.
- Product grid: two columns on narrow screens, three at medium widths, four on desktop. Product images use a consistent portrait 4:5 crop. Cards show image, sale or featured badge when relevant, product name, and current price; show the original price and discount when there is a sale.
- Include clear loading, error/retry, empty-result, and pagination states.

### Product detail

- Use a breadcrumb/page header, then a two-column desktop layout: image gallery on one side, product information and purchase controls on the other. Stack naturally on mobile.
- Show product name, current price, sale information, concise description, image thumbnails, size and color variant controls, stock state, quantity, and a prominent Add to cart action.
- Size and color selections must map to real variants. Disable unavailable combinations and make the selected value obvious. Keep the purchase action close to variant selection.

### Cart and checkout

- Cart: list product image, name, selected size/color, price, quantity controls, remove action, and a distinct order summary. Empty cart state should offer a direct return to shopping.
- Checkout: divide delivery address and payment method from the order summary. Show selected address clearly, allow adding an address, and offer Cash on Delivery and Razorpay options where available. Keep totals legible and the final order action prominent.
- Preserve reassurance and fee details near the final action; do not clutter the checkout with promotional decoration.

### Account and orders

- Auth screens (sign in, register, forgot/reset password) use a focused form layout, clear labels, visible validation/errors, and one primary action.
- Profile screens organize account details and saved addresses into bordered panels.
- Orders list and order detail screens prioritize status, order total, date, delivery information, and available actions such as tracking or cancellation.

## Components and interaction

- Use one consistent button system: primary orange-red action, outlined secondary action, danger action, and quiet text/icon actions. Keep touch targets comfortable and give every icon-only action an accessible label.
- Inputs and selects use light raised surfaces, crisp borders, clear labels, and a visible focus ring. Error, disabled, loading, and success states must remain distinct.
- Use thin borders and restrained motion. Product cards may lift slightly and images may zoom subtly on hover. Avoid motion that delays shopping; disable animation when reduced motion is preferred.
- Keep links, buttons, tabs, quantity controls, and filter options keyboard accessible. Do not rely on color alone to show selection or availability.
- Responsive behavior should preserve hierarchy and avoid horizontal page overflow. On mobile, prioritize product imagery, search/filter access, readable prices, and bottom navigation.

## Stitch prompt

Design a responsive multi-page e-commerce storefront for **SP Sports Trendz**, an Indian sportswear and activewear brand. Follow the visual system and screen requirements above. Create coordinated desktop and mobile concepts for Home, Shop all/catalog, Product detail, Cart, Checkout, and Account/Orders. Use warm off-white surfaces, deep ink, steel blue, and orange accents; Notable display headlines, Mukta Vaani body text, and Telex uppercase labels; sharp editorial layouts, crisp borders, geometric slashes, and real athletic product photography. Keep brand story artwork transparent over its page background. Make product variants and stock states clear, show rupee prices, include the “Free delivery above ₹300 · Code: FREE30” announcement strip, and keep the shopping path prominent and accessible. Use the supplied logo and preserve its geometric SP mark.
