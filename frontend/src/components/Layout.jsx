import Button from './Button'

import { useEffect, useRef, useState } from 'react'

import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'

import { useDispatch, useSelector } from 'react-redux'

import BrandLogo from './BrandLogo'
import {
  FacebookIcon,
  InstagramIcon,
  CloseIcon,
  LogOutIcon,
  SearchIcon,
  TruckIcon,
  XSocialIcon,
  YouTubeIcon,
} from './Icons'
import MobileBottomNav from './MobileBottomNav'
import ShoppingBagIcon from './ShoppingBagIcon'
import { useGsapButton } from '../hooks/useGsapButton'
import { logout } from '../store/authSlice'
import { resetCart } from '../store/cartSlice'

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Shop' },
]

const SOCIAL_ICONS = [
  { label: 'Instagram', Icon: InstagramIcon },
  { label: 'Facebook', Icon: FacebookIcon },
  { label: 'X', Icon: XSocialIcon },
  { label: 'YouTube', Icon: YouTubeIcon },
]

const PROMO_DELIVERY_THRESHOLD = '₹300'
const PROMO_COUPON_CODE = 'FREE30'

const SCROLL_THRESHOLD = 40

export default function Layout() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useSelector((state) => state.auth)
  const { item_count } = useSelector((state) => state.cart.data)
  const routeSearch = new URLSearchParams(location.search).get('search') || ''
  const [searchDraft, setSearchDraft] = useState(() => ({ key: location.search, value: routeSearch }))
  const searchQuery = searchDraft.key === location.search ? searchDraft.value : routeSearch
  const [searchOpen, setSearchOpen] = useState(false)
  const desktopSearchInputRef = useRef(null)
  const mobileSearchInputRef = useRef(null)

  useEffect(() => {
    if (!searchOpen) return
    const input = window.matchMedia('(min-width: 1024px)').matches
      ? desktopSearchInputRef.current
      : mobileSearchInputRef.current
    input?.focus()
  }, [searchOpen])

  const isLanding = location.pathname === '/'
  const [isScrolled, setIsScrolled] = useState(
    () => typeof window !== 'undefined' && window.scrollY > SCROLL_THRESHOLD,
  )

  useEffect(() => {
    if (!isLanding) return
    const syncScroll = () => setIsScrolled(window.scrollY > SCROLL_THRESHOLD)
    const frameId = window.requestAnimationFrame(syncScroll)
    window.addEventListener('scroll', syncScroll, { passive: true })
    return () => {
      window.cancelAnimationFrame(frameId)
      window.removeEventListener('scroll', syncScroll)
    }
  }, [isLanding])

  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0)
  }, [location.pathname, location.hash])

  const isTransparent = isLanding && !isScrolled
  const actionRef = useGsapButton({ hoverScale: 1.03 })
  const cartRef = useGsapButton({ hoverScale: 1.03 })

  const handleLogout = async () => {
    await dispatch(logout())
    dispatch(resetCart())
    navigate('/')
  }

  const handleSearch = (event) => {
    event.preventDefault()
    const query = searchQuery.trim()
    const params = new URLSearchParams()
    if (query) params.set('search', query)
    const search = params.toString()
    setSearchOpen(false)
    navigate(`/products${search ? `?${search}` : ''}`)
  }

  const linkClass = ({ isActive }) => {
    if (isTransparent) {
      return `border-b-2 px-1 py-2 text-sm font-medium transition-colors focus-visible:outline-white motion-reduce:transition-none ${
        isActive
          ? 'border-white text-white'
          : 'border-transparent text-white/85 hover:border-white/50 hover:text-white'
      }`
    }
    return `border-b-2 px-1 py-2 text-sm font-medium transition-colors focus-visible:outline-primary motion-reduce:transition-none ${
      isActive
        ? 'border-atomic-tangerine-300 text-ink'
        : 'border-transparent text-muted hover:border-ink/25 hover:text-ink'
    }`
  }

  const headerClass = isLanding
    ? `fixed inset-x-0 top-0 z-30 border-b-2 transition-[background-color,border-color,color] duration-200 motion-reduce:transition-none ${
        isTransparent
          ? 'border-transparent bg-transparent text-white'
          : 'border-ink bg-surface-elevated text-ink'
      }`
    : 'sticky top-0 z-30 border-b-2 border-ink bg-surface-elevated text-ink'

  const actionButtonClass = isTransparent
    ? 'hidden px-3 py-2 text-sm font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-white motion-reduce:transition-none md:inline-flex'
    : 'hidden px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-primary motion-reduce:transition-none md:inline-flex'

  const cartLinkClass = isTransparent
    ? 'inline-flex min-h-10 items-center gap-2 px-2 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-white motion-reduce:transition-none sm:px-3'
    : 'inline-flex min-h-10 items-center gap-2 px-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted focus-visible:outline-primary motion-reduce:transition-none sm:px-3'

  const mobileLogoutClass = isTransparent
    ? 'inline-flex min-h-10 items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white/90 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-white motion-reduce:transition-none md:hidden'
    : 'inline-flex min-h-10 items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-primary motion-reduce:transition-none md:hidden'

  const cartBadgeClass = isTransparent
    ? 'inline-flex h-5 min-w-5 items-center justify-center bg-atomic-tangerine-300 px-1 text-xs font-bold leading-none text-white'
    : 'inline-flex h-5 min-w-5 items-center justify-center bg-atomic-tangerine-300 px-1 text-xs font-bold leading-none text-white'

  const searchForm = (id, className, inputRef) => (
    <form
      role="search"
      aria-hidden={!searchOpen}
      onSubmit={handleSearch}
      className={`flex min-w-0 items-center border focus-within:border-primary ${
        isTransparent
          ? 'border-white/50 bg-white/10 text-white focus-within:border-white'
          : 'border-ink/25 bg-surface-elevated text-ink'
      } ${className}`}
    >
      <label htmlFor={id} className="sr-only">Search products</label>
      <input
        ref={inputRef}
        id={id}
        type="search"
        disabled={!searchOpen}
        tabIndex={searchOpen ? 0 : -1}
        value={searchQuery}
        onChange={(event) => setSearchDraft({ key: location.search, value: event.target.value })}
        placeholder="Search sportswear"
        className={`min-h-10 min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none ${
          isTransparent ? 'placeholder:text-white/70' : 'placeholder:text-muted'
        }`}
      />
      <Button
        type="submit"
        aria-label="Search products"
        disabled={!searchOpen}
        className="inline-flex min-h-10 w-10 shrink-0 items-center justify-center transition-colors hover:bg-ink/10 focus-visible:outline-primary"
      >
        <SearchIcon className="h-4 w-4" />
      </Button>
    </form>
  )

  return (
    <div className="flex min-h-dvh flex-col bg-page text-ink">
      <header className={headerClass}>
        <div className="bg-atomic-tangerine-300 text-white">
          <div className="mx-auto flex min-h-8 w-full max-w-7xl items-center justify-center gap-2 px-4 py-1 sm:justify-between sm:px-6 lg:px-8">
            <p className="flex min-w-0 items-center gap-1.5 truncate font-accent text-[0.65rem] uppercase tracking-[0.08em] sm:text-xs sm:tracking-[0.14em]">
              <TruckIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Free delivery above {PROMO_DELIVERY_THRESHOLD} · Code: {PROMO_COUPON_CODE}</span>
            </p>
            <div className="hidden shrink-0 items-center gap-3 sm:flex" role="group" aria-label="Social media">
              {SOCIAL_ICONS.map(({ label, Icon }) => (
                <span key={label} role="img" aria-label={label} title={label} className="text-white/90">
                  <Icon className="h-3.5 w-3.5" />
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex min-h-16 items-center justify-between gap-3 py-2">
            <Link
              to="/"
              className={`shrink-0 leading-none transition-colors motion-reduce:transition-none ${
                isTransparent
                  ? 'text-white focus-visible:outline-white'
                  : 'text-ink focus-visible:outline-primary'
              }`}
              aria-label="SP Sports Trendz home"
            >
              <BrandLogo tone={isTransparent ? 'light' : 'dark'} size="header" />
            </Link>

            <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
              {NAV_LINKS.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.end} className={linkClass}>
                  {link.label}
                </NavLink>
              ))}
              {user && (
                <>
                  <NavLink to="/orders" className={linkClass}>Orders</NavLink>
                  <NavLink to="/profile" className={linkClass}>Account</NavLink>
                  {user.is_staff && user.is_superuser && (
                    <NavLink to="/admin" className={linkClass}>Admin</NavLink>
                  )}
                </>
              )}
            </nav>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <div
                id="desktop-product-search"
                className={`hidden overflow-hidden transition-[max-width,opacity] duration-200 motion-reduce:transition-none lg:block ${
                  searchOpen ? 'max-w-64 opacity-100' : 'pointer-events-none max-w-0 opacity-0'
                }`}
              >
                {searchForm('desktop-search-input', 'w-64', desktopSearchInputRef)}
              </div>
              <Button
                type="button"
                aria-label={searchOpen ? 'Close search' : 'Open search'}
                aria-expanded={searchOpen}
                aria-controls="desktop-product-search mobile-product-search"
                onClick={() => setSearchOpen((open) => !open)}
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center transition-colors ${
                  isTransparent
                    ? 'text-white hover:bg-white/10 focus-visible:outline-white'
                    : 'text-ink hover:bg-surface-muted focus-visible:outline-primary'
                }`}
              >
                {searchOpen
                  ? <CloseIcon className="h-5 w-5" />
                  : <SearchIcon className="h-5 w-5" />}
              </Button>
              <Link
                ref={cartRef}
                to="/cart"
                className={cartLinkClass}
                aria-label={item_count > 0 ? `Cart, ${item_count} items` : 'Cart'}
              >
                <ShoppingBagIcon className="h-5 w-5 shrink-0" />
                <span className="hidden sm:inline">Cart</span>
                {item_count > 0 && (
                  <span className={cartBadgeClass}>{item_count > 99 ? '99+' : item_count}</span>
                )}
              </Link>
              {user && (
                <Button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Log out"
                  className={mobileLogoutClass}
                >
                  <LogOutIcon className="h-4 w-4 shrink-0" />
                  <span className="sr-only sm:not-sr-only">Log out</span>
                </Button>
              )}
              {user ? (
                <Button ref={actionRef} type="button" onClick={handleLogout} className={actionButtonClass}>
                  Log out
                </Button>
              ) : (
                <Link ref={actionRef} to="/login" className={actionButtonClass}>
                  Sign in
                </Link>
              )}
            </div>
          </div>

          <div
            id="mobile-product-search"
            className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none lg:hidden ${
              searchOpen ? 'grid-rows-[1fr] pb-3 opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="min-h-0 overflow-hidden">
              {searchForm('mobile-search-input', 'w-full', mobileSearchInputRef)}
            </div>
          </div>
        </div>
      </header>

      <main className="w-full flex-1">
        <Outlet />
      </main>

      <footer className="border-t-4 border-atomic-tangerine-300 bg-ink pb-[calc(4rem+env(safe-area-inset-bottom))] text-white md:pb-0">
        <div className="border-b border-white/15">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-end sm:justify-between sm:px-6 lg:px-8">
            <p className="font-heading text-3xl font-bold uppercase leading-none text-white sm:text-5xl">
              SP Sports Trendz
            </p>
            <Link
              to="/products"
              className="inline-flex min-h-11 w-fit shrink-0 items-center bg-atomic-tangerine-300 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-atomic-tangerine-400 focus-visible:outline-white"
            >
              Shop all gear
            </Link>
          </div>
        </div>
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-5 lg:px-8">
          <div className="sm:col-span-2 lg:col-span-2">
            <BrandLogo tone="light" size="footer" className="text-white" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/75">
              Activewear and sportswear built for daily training, running, and match days.
            </p>
          </div>
          <div>
            <h2 className="font-accent text-xs uppercase tracking-[0.18em] text-white/60">Shop</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-white/85">
              <li><Link to="/products" className="transition-colors hover:text-atomic-tangerine focus-visible:outline-white">All products</Link></li>
              <li><Link to="/products?featured=true" className="transition-colors hover:text-atomic-tangerine focus-visible:outline-white">Featured</Link></li>
              <li><Link to="/cart" className="transition-colors hover:text-atomic-tangerine focus-visible:outline-white">Cart</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="font-accent text-xs uppercase tracking-[0.18em] text-white/60">Help</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-white/85">
              <li><Link to="/contact" className="transition-colors hover:text-atomic-tangerine focus-visible:outline-white">Contact</Link></li>
              <li><Link to="/shipping" className="transition-colors hover:text-atomic-tangerine focus-visible:outline-white">Shipping</Link></li>
              <li><Link to="/returns" className="transition-colors hover:text-atomic-tangerine focus-visible:outline-white">Returns</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="font-accent text-xs uppercase tracking-[0.18em] text-white/60">Account &amp; legal</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-white/85">
              {user ? (
                <>
                  <li><Link to="/orders" className="transition-colors hover:text-atomic-tangerine focus-visible:outline-white">Orders</Link></li>
                  <li><Link to="/profile" className="transition-colors hover:text-atomic-tangerine focus-visible:outline-white">Profile</Link></li>
                </>
              ) : (
                <>
                  <li><Link to="/login" className="transition-colors hover:text-atomic-tangerine focus-visible:outline-white">Sign in</Link></li>
                  <li><Link to="/register" className="transition-colors hover:text-atomic-tangerine focus-visible:outline-white">Create account</Link></li>
                </>
              )}
              <li><Link to="/privacy" className="transition-colors hover:text-atomic-tangerine focus-visible:outline-white">Privacy</Link></li>
              <li><Link to="/terms" className="transition-colors hover:text-atomic-tangerine focus-visible:outline-white">Terms</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/15">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p>© {new Date().getFullYear()} SP Sports Trendz</p>
            <p className="font-accent uppercase tracking-[0.16em]">Train every day</p>
          </div>
        </div>
      </footer>

      <MobileBottomNav user={user} itemCount={item_count} />
    </div>
  )
}
