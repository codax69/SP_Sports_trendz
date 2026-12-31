import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { useDispatch, useSelector } from 'react-redux'

import { Button, ErrorAlert, Field, controlClass } from '../components/ui'
import { clearAuthError, login } from '../store/authSlice'

export default function Login() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, loading, error, initialized } = useSelector((state) => state.auth)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    dispatch(clearAuthError())
  }, [dispatch])

  useEffect(() => {
    if (user?.is_staff && user?.is_superuser) {
      const next = new URLSearchParams(location.search).get('next')
      navigate(next && next.startsWith('/') ? next : '/', { replace: true })
    }
  }, [user, location.search, navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    const result = await dispatch(login({ email, password }))
    if (login.fulfilled.match(result)) {
      const next = new URLSearchParams(location.search).get('next')
      navigate(next && next.startsWith('/') ? next : '/', { replace: true })
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 py-10">
      <div className="w-full max-w-md rounded-panel border border-line bg-surface p-6 md:p-8">
        <div className="mb-6">
          <p className="font-heading text-2xl text-primary">My Clothes</p>
          <h1 className="mt-2 text-2xl text-ink">Admin sign in</h1>
          <p className="mt-1 text-sm text-muted">
            Use your Django superuser credentials to manage the store.
          </p>
        </div>

        <ErrorAlert>{error}</ErrorAlert>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <Field label="Email or username">
            <input
              type="text"
              required
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={controlClass}
              placeholder="admin or admin@example.com"
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={controlClass}
            />
          </Field>
          <Button
            type="submit"
            className="w-full"
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        <p className="mt-6 text-sm text-muted">
          Need the customer store?{' '}
          <a href="http://localhost:5173" className="font-medium text-primary underline">
            Open storefront
          </a>
        </p>
        {initialized && !user && !error && (
          <p className="mt-2 text-sm text-muted">Enter your superuser credentials above.</p>
        )}
      </div>
    </div>
  )
}
