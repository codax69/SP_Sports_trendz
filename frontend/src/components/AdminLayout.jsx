import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'

import { useDispatch, useSelector } from 'react-redux'

import BrandLogo from './BrandLogo'
import { LogOutIcon } from './Icons'
import { logout } from '../store/authSlice'
import { resetCart } from '../store/cartSlice'

const ADMIN_LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/payments', label: 'Payments' },
  { to: '/admin/audit-log', label: 'Audit log' },
]

export default function AdminLayout() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)

  const handleLogout = async () => {
    await dispatch(logout())
    dispatch(resetCart())
    navigate('/admin/login', { replace: true })
  }

  const navClass = ({ isActive }) =>
    `block whitespace-nowrap border-l-2 px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-primary motion-reduce:transition-none ${
      isActive
        ? 'border-atomic-tangerine-300 bg-surface-muted font-semibold text-ink'
        : 'border-transparent text-muted hover:bg-surface-muted hover:text-ink'
    }`

  const mobileNavClass = ({ isActive }) =>
    `whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-primary motion-reduce:transition-none ${
      isActive
        ? 'border-atomic-tangerine-300 font-semibold text-ink'
        : 'border-transparent text-muted hover:text-ink'
    }`

  return (
    <div className="flex min-h-dvh flex-col bg-page text-ink">
      <header className="sticky top-0 z-30 border-b border-ink/15 bg-surface-elevated">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link to="/admin" className="leading-none focus-visible:outline-primary" aria-label="Admin dashboard">
              <BrandLogo tone="dark" size="header" />
            </Link>
            <span className="border border-ink/20 bg-surface-muted px-2 py-0.5 font-accent text-xs uppercase tracking-[0.12em] text-ink">
              Admin
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted sm:inline">{user?.email}</span>
            <Link
              to="/"
              className="border border-ink/25 px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted focus-visible:outline-primary"
            >
              Storefront
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 border border-ink/25 px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted focus-visible:outline-primary"
            >
              <LogOutIcon className="h-3.5 w-3.5" />
              <span>Log out</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Admin mobile navigation"
          className="flex gap-1 overflow-x-auto border-t border-ink/10 px-4 lg:hidden"
        >
          {ADMIN_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={mobileNavClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <aside className="hidden w-56 shrink-0 lg:block">
          <nav aria-label="Admin navigation" className="sticky top-24 border border-ink/15 bg-surface-elevated py-2">
            {ADMIN_LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
                {link.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
