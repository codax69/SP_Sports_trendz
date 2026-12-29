import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'

import { useDispatch, useSelector } from 'react-redux'

import { logout } from '../store/authSlice'
import { resetCart } from '../store/cartSlice'

export default function Layout() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const { item_count } = useSelector((state) => state.cart.data)

  const handleLogout = async () => {
    await dispatch(logout())
    dispatch(resetCart())
    navigate('/')
  }

  const linkClass = ({ isActive }) =>
    `text-sm font-medium transition ${isActive ? 'text-red-600' : 'text-gray-700 hover:text-red-600'}`

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="text-lg font-extrabold tracking-tight text-gray-900">
            MY CLOTHES
          </Link>
          <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
            <NavLink to="/" end className={linkClass}>Home</NavLink>
            <NavLink to="/products" className={linkClass}>Shop</NavLink>
            {user && <NavLink to="/orders" className={linkClass}>Orders</NavLink>}
            {user && <NavLink to="/profile" className={linkClass}>Profile</NavLink>}
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <Link to="/cart" className="relative rounded-lg px-2 py-1 font-medium text-gray-800 hover:bg-gray-100" aria-label={`Cart, ${item_count} items`}>
              Cart
              {item_count > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white">
                  {item_count}
                </span>
              )}
            </Link>
            {user ? (
              <button type="button" onClick={handleLogout} className="rounded-lg border border-gray-300 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100">
                Log out
              </button>
            ) : (
              <Link to="/login" className="rounded-lg bg-gray-900 px-3 py-1.5 font-semibold text-white hover:bg-gray-700">
                Sign in
              </Link>
            )}
          </div>
        </div>
        <nav className="flex gap-5 overflow-x-auto border-t border-gray-100 px-4 py-2 md:hidden" aria-label="Mobile navigation">
          <NavLink to="/" end className={linkClass}>Home</NavLink>
          <NavLink to="/products" className={linkClass}>Shop</NavLink>
          {user && <NavLink to="/orders" className={linkClass}>Orders</NavLink>}
          {user && <NavLink to="/profile" className={linkClass}>Profile</NavLink>}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Outlet />
      </main>

      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <p className="font-extrabold text-gray-900">MY CLOTHES</p>
            <p className="mt-2 text-sm text-gray-600">Everyday sportswear, built to move.</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">Shop</p>
            <ul className="mt-2 space-y-1 text-sm text-gray-600">
              <li><Link to="/products" className="hover:text-red-600">All products</Link></li>
              <li><Link to="/cart" className="hover:text-red-600">Cart</Link></li>
              <li><Link to="/orders" className="hover:text-red-600">Orders</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">Help</p>
            <ul className="mt-2 space-y-1 text-sm text-gray-600">
              <li><Link to="/contact" className="hover:text-red-600">Contact</Link></li>
              <li><Link to="/shipping" className="hover:text-red-600">Shipping</Link></li>
              <li><Link to="/returns" className="hover:text-red-600">Returns</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">Policies</p>
            <ul className="mt-2 space-y-1 text-sm text-gray-600">
              <li><Link to="/privacy" className="hover:text-red-600">Privacy</Link></li>
              <li><Link to="/terms" className="hover:text-red-600">Terms</Link></li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  )
}
