import { NavLink, Outlet, useNavigate } from 'react-router-dom'

import { useDispatch, useSelector } from 'react-redux'

import { logout } from '../store/authSlice'

const navGroups = [
  {
    title: 'Overview',
    links: [{ to: '/', label: 'Dashboard', end: true }],
  },
  {
    title: 'Catalog',
    links: [
      { to: '/categories', label: 'Categories' },
      { to: '/products', label: 'Products' },
      { to: '/variants', label: 'Variants' },
      { to: '/images', label: 'Product images' },
    ],
  },
  {
    title: 'Operations',
    links: [
      { to: '/orders', label: 'Orders' },
      { to: '/customers', label: 'Customers' },
      { to: '/payments', label: 'Payments' },
      { to: '/webhooks', label: 'Webhook events' },
      { to: '/audit-log', label: 'Audit log' },
    ],
  },
]

const navLinkClass = ({ isActive }) =>
  `block rounded-control px-3 py-2 text-sm font-medium transition-colors duration-150 ${
    isActive
      ? 'bg-primary text-surface'
      : 'text-muted hover:bg-peach-glow-900 hover:text-ink'
  }`

export default function Layout() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)

  async function handleLogout() {
    await dispatch(logout())
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-page text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div className="flex items-baseline gap-3">
            <span className="font-heading text-lg tracking-wider text-primary">My Clothes</span>
            <span className="font-accent text-xs uppercase tracking-widest text-muted">Admin</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-muted">{user?.email}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-control border border-control-line px-3 py-1.5 font-medium text-primary hover:bg-primary hover:text-surface"
            >
              Sign out
            </button>
          </div>
        </div>
        <nav aria-label="Mobile sections" className="border-t border-line px-4 py-2 md:hidden">
          <div className="flex gap-2 overflow-x-auto">
            <NavLink to="/" end className={navLinkClass}>
              Dashboard
            </NavLink>
            {navGroups.slice(1).flatMap((group) =>
              group.links.map((link) => (
                <NavLink key={link.to} to={link.to} className={navLinkClass}>
                  {link.label}
                </NavLink>
              )),
            )}
          </div>
        </nav>
      </header>

      <div className="mx-auto flex max-w-[1400px] gap-6 px-4 py-6 md:px-6">
        <aside className="hidden w-56 shrink-0 md:block" aria-label="Admin sections">
          <div className="space-y-6">
            {navGroups.map((group) => (
              <div key={group.title}>
                <h2 className="mb-2 px-3 font-heading text-sm text-ink">
                  {group.title}
                </h2>
                <nav className="space-y-1">
                  {group.links.map((link) => (
                    <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass}>
                      {link.label}
                    </NavLink>
                  ))}
                </nav>
              </div>
            ))}
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
