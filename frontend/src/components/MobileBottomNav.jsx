import { NavLink } from 'react-router-dom'

import { GridIcon, HomeIcon, PackageIcon, UserIcon } from './Icons'
import ShoppingBagIcon from './ShoppingBagIcon'

export default function MobileBottomNav({ user, itemCount = 0 }) {
  const navItems = user
    ? [
        { to: '/', label: 'Home', end: true, icon: HomeIcon },
        { to: '/products', label: 'Shop', icon: GridIcon },
        { to: '/cart', label: 'Cart', icon: ShoppingBagIcon, badge: itemCount },
        { to: '/orders', label: 'Orders', icon: PackageIcon },
        { to: '/profile', label: 'Account', icon: UserIcon },
      ]
    : [
        { to: '/', label: 'Home', end: true, icon: HomeIcon },
        { to: '/products', label: 'Shop', icon: GridIcon },
        { to: '/cart', label: 'Cart', icon: ShoppingBagIcon, badge: itemCount },
        { to: '/login', label: 'Sign in', icon: UserIcon },
      ]

  const gridCols = user ? 'grid-cols-5' : 'grid-cols-4'

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-white/15 bg-ink pb-[env(safe-area-inset-bottom)] text-white md:hidden"
    >
      <ul className={`grid ${gridCols}`}>
        {navItems.map((item) => {
          const IconComponent = item.icon
          const hasBadge = typeof item.badge === 'number' && item.badge > 0
          const label = hasBadge ? `${item.label}, ${item.badge} items` : item.label

          return (
            <li key={item.to} className="min-w-0">
              <NavLink
                to={item.to}
                end={item.end}
                aria-label={label}
                className={({ isActive }) =>
                  `-mt-0.5 flex min-h-16 flex-col items-center justify-center gap-1 border-t-2 px-1 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white motion-reduce:transition-none ${
                    isActive
                      ? 'border-atomic-tangerine text-white'
                      : 'border-transparent text-white/60 hover:text-white'
                  }`
                }
              >
                <span className="relative inline-flex items-center justify-center">
                  <IconComponent className="h-5 w-5 shrink-0" />
                  {hasBadge && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center bg-atomic-tangerine-300 px-1 text-[0.6rem] font-bold leading-none text-white tabular-nums"
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </span>
                <span className="truncate font-accent text-[0.62rem] uppercase leading-none tracking-[0.08em]">
                  {item.label}
                </span>
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
