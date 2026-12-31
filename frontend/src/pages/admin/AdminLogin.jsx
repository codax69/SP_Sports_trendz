import { useState } from 'react'

import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import { useDispatch, useSelector } from 'react-redux'

import { extractError } from '../../api/client'
import AuthLayout, { AUTH_INPUT_CLASS, PasswordInput } from '../../components/AuthLayout'
import { ErrorState } from '../../components/StateViews'
import { useGsapButton } from '../../hooks/useGsapButton'
import { usePageTitle } from '../../hooks/usePageTitle'
import { adminLogin, clearAuthError } from '../../store/authSlice'
import { getSafeNextPath } from '../../utils/format'

export default function AdminLogin() {
  usePageTitle('Admin sign in')
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { loading, error } = useSelector((state) => state.auth)
  const [form, setForm] = useState({ email: '', password: '' })
  const [localError, setLocalError] = useState(null)
  const submitRef = useGsapButton({ hoverScale: 1.015 })

  const nextParam = getSafeNextPath(params.get('next'), '/admin')
  const next = nextParam.startsWith('/admin') ? nextParam : '/admin'

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLocalError(null)
    dispatch(clearAuthError())
    const result = await dispatch(adminLogin(form))
    if (adminLogin.fulfilled.match(result)) {
      navigate(next, { replace: true })
    } else {
      setLocalError(extractError(result.payload))
    }
  }

  return (
    <AuthLayout
      title="Admin sign in"
      subtitle="Sign in with your superuser credentials to manage store operations."
      error={(localError || error) ? <ErrorState message={extractError(localError || error)} /> : null}
      footer={(
        <div className="flex items-center justify-between text-sm">
          <Link to="/login" className="text-primary hover:underline">
            Customer sign in
          </Link>
          <Link to="/" className="font-semibold text-ink hover:underline">
            Back to store
          </Link>
        </div>
      )}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="admin-login-email" className="block text-sm font-semibold text-ink">
            Email or username
          </label>
          <input
            id="admin-login-email"
            name="email"
            type="text"
            required
            autoComplete="username"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            className={AUTH_INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="admin-login-password" className="block text-sm font-semibold text-ink">
            Password
          </label>
          <PasswordInput
            id="admin-login-password"
            name="password"
            autoComplete="current-password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
        </div>

        <button
          ref={submitRef}
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="mt-2 min-h-11 w-full bg-atomic-tangerine-300 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-atomic-tangerine-200 focus-visible:outline-primary disabled:opacity-60 motion-reduce:transition-none"
        >
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  )
}
