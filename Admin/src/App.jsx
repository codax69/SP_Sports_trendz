import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'

import { useDispatch, useSelector } from 'react-redux'

import { setOnAuthExpired } from './api/client'
import Layout from './components/Layout'
import Loading from './components/Loading'
import ProtectedRoute from './components/ProtectedRoute'
import { clearAuth, restoreSession } from './store/authSlice'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Categories = lazy(() => import('./pages/Categories'))
const Products = lazy(() => import('./pages/Products'))
const Variants = lazy(() => import('./pages/Variants'))
const ProductImages = lazy(() => import('./pages/ProductImages'))
const Orders = lazy(() => import('./pages/Orders'))
const OrderDetail = lazy(() => import('./pages/OrderDetail'))
const Customers = lazy(() => import('./pages/Customers'))
const Payments = lazy(() => import('./pages/Payments'))
const WebhookEvents = lazy(() => import('./pages/WebhookEvents'))
const AuditLog = lazy(() => import('./pages/AuditLog'))
const Login = lazy(() => import('./pages/Login'))

function withAuth(element) {
  return <ProtectedRoute>{element}</ProtectedRoute>
}

export default function App() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useSelector((state) => state.auth)

  useEffect(() => {
    dispatch(restoreSession())
  }, [dispatch])

  useEffect(() => {
    setOnAuthExpired(() => {
      dispatch(clearAuth())
      const next = encodeURIComponent(location.pathname + location.search)
      navigate(`/login?next=${next}`, { replace: true })
    })
  }, [dispatch, navigate, location])

  return (
    <Suspense fallback={<Loading label="Loading page..." />}>
      <Routes>
        <Route
          path="/login"
          element={user?.is_staff && user?.is_superuser ? <Navigate to="/" replace /> : <Login />}
        />
        <Route element={withAuth(<Layout />)}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/products" element={<Products />} />
          <Route path="/variants" element={<Variants />} />
          <Route path="/images" element={<ProductImages />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:orderNumber" element={<OrderDetail />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/payments" element={<Payments />} />
          <Route path="/webhooks" element={<WebhookEvents />} />
          <Route path="/audit-log" element={<AuditLog />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
