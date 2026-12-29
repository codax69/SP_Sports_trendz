# My Clothes: MVP TRD (Frontend and Backend)

Based on the original My Clothes TRD · 28 December 2026 · Draft for review

## Gaps found in the original TRD

| Gap | Why it matters | MVP decision |
| --- | --- | --- |
| MySQL and MongoDB are both listed, but MongoDB has no stated use | Extra cost and complexity | MySQL only |
| Stock is reduced only after payment | Two buyers can pay for the last item | Reserve stock when the order is created |
| COD is required, but has no flow or API | COD orders cannot be built or tested | Separate COD path |
| Both `POST /checkout/` and `POST /orders/create/` exist | Unclear responsibility | Preview and create are separate, clear APIs |
| No APIs for addresses, password reset, search, filters or shipment updates | Core journeys are incomplete | Added below |
| No table for webhook event IDs | Idempotency cannot be enforced | Add `webhook_events` |
| Orders have no payment method or reservation expiry | Cannot handle COD or unpaid orders | Add both fields |
| Tax and shipping charge rules are missing | Totals cannot be calculated | Business must confirm |
| Notification channel is not defined | Completion criteria cannot be tested | Email only |
| No courier is named | Integration cannot be estimated | Admin enters tracking manually |
| Custom admin dashboard and Django Admin are both implied | Possible duplicate work | Django Admin only |
| JWT storage on the browser is not defined | Security risk | Access token in memory, refresh token in HttpOnly cookie |
| No backup, monitoring or deployment plan | Data loss and unnoticed failures | Basic plan included |
| No policy pages | Customers and payment gateway review need them | Add static pages |
| No measurable performance targets | “Fast” cannot be tested | Targets included |

## MVP scope

**Goal:** a customer can find a product, pick size and color, pay online or by COD, and track the order. The store owner can manage products and orders.

| In MVP | Later |
| --- | --- |
| Email and password login, password reset | OTP and social login |
| Categories, product list, details, search, filters | Recommendations, best sellers |
| Size and color variants with stock | Multiple warehouses |
| Cart for logged-in users | Guest cart and guest checkout, wishlist |
| Razorpay and COD | Coupons, wallet |
| Order history, status, cancel before packing | Self-service returns and automatic refunds |
| Manual shipping and tracking link | Courier API |
| Django Admin | Custom React dashboard, analytics |
| Order emails | SMS, WhatsApp, reviews |

Returns and refunds are handled manually by the owner through support and the Razorpay dashboard. The owner then updates the order in Django Admin.

## Part 1: Frontend TRD

### Stack

React, Vite, JavaScript, Tailwind CSS v4, React Router, Redux Toolkit and Axios. Redux holds login and cart state.

### Pages

| Route | Page | Main functions | Login |
| --- | --- | --- | --- |
| `/` | Home | Banner, categories, featured and new products | No |
| `/products` | Listing | Search, filter by category, size, color and price; sort; pagination | No |
| `/products/:slug` | Details | Images, variant selection, stock state, add to cart | No |
| `/login`, `/register` | Authentication | Sign in and sign up | No |
| `/forgot-password`, `/reset-password` | Password reset | Request and set a new password | No |
| `/cart` | Cart | Change quantity, remove item, subtotal | Yes |
| `/checkout` | Checkout | Address, order summary, Razorpay or COD | Yes |
| `/orders/:orderNumber/result` | Payment result | Success, pending or failed; retry payment | Yes |
| `/orders`, `/orders/:orderNumber` | Orders | History, status, tracking link, cancel | Yes |
| `/profile` | Profile | Name, phone, addresses | Yes |
| `/privacy`, `/terms`, `/returns`, `/shipping`, `/contact` | Static pages | Store policies | No |

### Rules

- All prices and totals come from the backend. The frontend never calculates the payable amount.
- Disable out-of-stock variants and require size and color before adding to cart.
- Disable the pay button while a request is running, to prevent duplicate orders.
- Show “Payment successful” only after the backend confirms it. If confirmation is delayed, show “Pending” and check the order again.
- Keep the access token in memory. On a 401 response, Axios refreshes it once, then sends the user to login.
- After login, return the user to the page they came from.
- Every data page has loading, empty and error states.
- Never put the Razorpay secret or Cloudinary secret in frontend code.

### Quality targets

- Mobile-first layout that works from 360 px width.
- Lazy-loaded pages and images, with resized images from Cloudinary.
- Largest Contentful Paint under 2.5 seconds on product pages, on a typical mobile connection.
- Labelled form fields, keyboard access and image alt text.
- Unique page titles. A React and Vite single-page app has limited SEO, so server rendering can be reviewed later.

### Frontend done when

- [ ] A new user can register, buy by Razorpay and by COD, and see both orders.
- [ ] Failed and closed payment windows allow retry.
- [ ] All pages work on mobile and desktop.

## Part 2: Backend TRD

### Stack and apps

Python, Django, Django REST Framework, JWT, MySQL (InnoDB), Razorpay and Cloudinary.

| App | Responsibility |
| --- | --- |
| `accounts` | Users, login, addresses |
| `catalog` | Categories, products, variants, images, stock |
| `cart` | Cart and cart items |
| `orders` | Checkout, orders, cancellation, shipment details |
| `payments` | Razorpay, COD, webhooks |
| `notifications` | Order emails |

### Database

| Table | Key fields and rules |
| --- | --- |
| `users` | full\_name, email (unique), phone, password hash, is\_staff, is\_active |
| `addresses` | user\_id, name, phone, address, city, state, pincode, country |
| `categories` | name, slug (unique), parent\_id, image, is\_active |
| `products` | category\_id, name, slug (unique), description, base\_price, discount\_price, status, is\_featured |
| `product_variants` | product\_id, size, color, sku (unique), stock\_quantity (never below 0), price\_adjustment |
| `product_images` | product\_id, image\_url, display\_order, is\_primary |
| `carts` | user\_id (unique) |
| `cart_items` | cart\_id, variant\_id, quantity; one row per variant in a cart |
| `orders` | order\_number (unique), user\_id, amounts, payment\_method, payment\_status, order\_status, address snapshot, idempotency\_key, expires\_at, courier\_name, tracking\_number, tracking\_url |
| `order_items` | order\_id, product\_id, variant\_id, name, size and color snapshots, unit\_price, quantity, total |
| `payments` | order\_id, gateway\_order\_id, gateway\_payment\_id (unique), amount, status |
| `webhook_events` | event\_id (unique), event\_type, payload, processed\_at |

Use decimal types for money. Index slugs, category, price, order user and order status.

### APIs

Base URL: `/api/v1/`

| Method and path | Purpose |
| --- | --- |
| `POST /auth/register/`, `/auth/login/`, `/auth/logout/`, `/auth/token/refresh/` | Sessions; logout blacklists the refresh token |
| `POST /auth/password/forgot/`, `/auth/password/reset/` | Password reset |
| `GET, PUT /auth/profile/` | Profile |
| `GET, POST /addresses/`; `PUT, DELETE /addresses/{id}/` | Addresses |
| `GET /categories/` | Category tree |
| `GET /products/?search=&category=&size=&color=&min_price=&max_price=&featured=&sort=&page=` | List and search |
| `GET /products/{slug}/` | Details with variants and images |
| `GET /cart/`; `POST /cart/items/`; `PUT, DELETE /cart/items/{id}/` | Cart |
| `POST /checkout/preview/` | Check stock and return totals |
| `POST /orders/` | Create order (Razorpay or COD) |
| `GET /orders/`; `GET /orders/{order_number}/` | Own orders |
| `POST /orders/{order_number}/cancel/` | Cancel before packing |
| `POST /payments/create-order/` | Create or reuse the Razorpay order |
| `POST /payments/verify/` | Verify checkout signature |
| `POST /payments/webhook/` | Verify and process Razorpay events |

### Order and payment flow

1. The backend recalculates prices and locks the variant rows in a database transaction.
2. It checks stock, creates the order and reduces stock to reserve it.
3. **COD:** order status becomes Confirmed and payment status COD Pending.
4. **Razorpay:** order status is Pending Payment, with a 15-minute expiry (proposed).
5. The verify API or the webhook marks it Paid and Confirmed. Both check the amount, and running twice has no extra effect.
6. A scheduled job cancels expired unpaid orders and restores stock once. It checks Razorpay before cancelling.
7. A payment that arrives after cancellation is flagged for manual refund.
8. The cart is cleared and the email is sent only after the order is Confirmed.

**Order status:** Pending Payment → Confirmed → Packed → Shipped → Delivered. Cancelled is allowed from Pending Payment or Confirmed.

**Payment status:** Pending, COD Pending, Paid, Failed, Refund Required, Refunded.

### Admin (Django Admin)

- Manage categories, products, variants, stock and images.
- View customers, orders and payments.
- Move orders through allowed statuses only, and add tracking details.
- Cancelling an order restores stock. A cancelled paid order becomes Refund Required.
- Mark COD orders Paid after cash is received.
- Keep a log of admin changes. Payment records are read-only.

### Security and operations

- Users can access only their own cart, addresses and orders.
- Verify payment and webhook signatures. Store secrets in environment variables.
- Rate-limit login, registration, password reset and order creation.
- Use HTTPS, `DEBUG=False`, restricted CORS, secure cookies and CSRF protection for cookie-based requests.
- Keep separate test and live Razorpay keys.
- Take daily database backups and test one restore before launch.
- Log errors and alert on payment or webhook failures.
- Add to the original environment variables: email service settings and CORS allowed origins.

### Backend done when

- [ ] Two buyers cannot both get the last item.
- [ ] Duplicate webhooks and repeated order requests cause no duplicates.
- [ ] Expired and cancelled orders restore stock exactly once.
- [ ] A user cannot read another user’s data.
- [ ] Most API responses take under 500 ms at an agreed test load.

## Build order

| Stage | Backend | Frontend |
| --- | --- | --- |
| 1 | Project setup, database, login | Setup, layout, login pages |
| 2 | Catalog and Django Admin | Home, listing, details |
| 3 | Cart and addresses | Cart and profile |
| 4 | Orders, COD, Razorpay, emails | Checkout, payment result, orders |
| 5 | Security tests, deployment | Mobile testing, policy pages |

## Questions to confirm before development

- What are the shipping charges and the free-shipping limit?
- How is GST applied: included in price or added? What invoice is needed?
- Which pincodes allow COD, and is there a maximum COD amount?
- What are the return and cancellation policies?
- Which email service and hosting provider will be used?
- What launch date, team size and expected traffic should we plan for?
