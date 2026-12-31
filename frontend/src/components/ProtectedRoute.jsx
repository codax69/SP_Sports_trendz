import { Navigate, useLocation } from 'react-router-dom'

import { useSelector } from 'react-redux'

import Loading from './Loading'

export default function ProtectedRoute({ children, requireStaff = false }) {
  const { user, initialized } = useSelector((state) => state.auth)
  const location = useLocation()

  if (!initialized) return <Loading label="Checking your session..." />
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search)
    const loginPath = requireStaff ? '/admin/login' : '/login'
    return <Navigate to={`${loginPath}?next=${next}`} replace />
  }
  if (requireStaff && !(user.is_staff && user.is_superuser)) {
    return <Navigate to="/admin/login" replace />
  }
  return children
}
