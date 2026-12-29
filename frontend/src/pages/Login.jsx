import { useState } from 'react'

import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import { useDispatch, useSelector } from 'react-redux'

import { ErrorState } from '../components/StateViews'
import { usePageTitle } from '../hooks/usePageTitle'
import { clearAuthError, login } from '../store/authSlice'
import { extractError } from '../api/client'

export default function Login() {
  usePageTitle('Sign in')
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { loading, error } = useSelector((state) => state.auth)
  const [form, setForm] = useState({ email: '', password: '' })
  const [localError, setLocalError] = useState(null)

  const next = params.get('next') || '/'

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLocalError(null)
    dispatch(clearAuthError())
    const result = await dispatch(login(form))
    if (login.fulfilled.match(result)) navigate(next, { replace: true })
    else setLocalError(extractError(result.payload))
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold text-gray-900">Sign in</h1>
      <p className="mt-1 text-sm text-gray-600">Welcome back to My Clothes.</p>
      {(localError || error) && <div className="mt-4"><ErrorState message={extractError(localError || error)} /></div>}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm font-semibold text-gray-700">
          Email
          <input type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal" />
        </label>
        <label className="block text-sm font-semibold text-gray-700">
          Password
          <input type="password" required autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal" />
        </label>
        <button type="submit" disabled={loading} className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50">
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
      <div className="mt-4 flex justify-between text-sm">
        <Link to={`/forgot-password?next=${encodeURIComponent(next)}`} className="text-red-600 hover:underline">Forgot password?</Link>
        <Link to={`/register?next=${encodeURIComponent(next)}`} className="font-semibold text-gray-900 hover:underline">Create account</Link>
      </div>
    </div>
  )
}
