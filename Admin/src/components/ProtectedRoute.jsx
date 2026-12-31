import { Navigate, useLocation } from 'react-router-dom'

import { useSelector } from 'react-redux'

import Loading from './Loading'

export default function ProtectedRoute({ children }) {
  const { user, initialized } = useSelector((state) => state.auth)
  const location = useLocation()

  if (!initialized) return <Loading label="Checking admin session..." />
  if (!(user?.is_staff && user?.is_superuser)) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?next=${next}`} replace />
  }
  return children
}
