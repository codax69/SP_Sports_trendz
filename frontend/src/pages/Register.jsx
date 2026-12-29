import { useState } from 'react'

import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import { useDispatch, useSelector } from 'react-redux'

import { extractError } from '../api/client'
import { ErrorState } from '../components/StateViews'
import { usePageTitle } from '../hooks/usePageTitle'
import { register } from '../store/authSlice'

export default function Register() {
  usePageTitle('Create account')
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { loading, error } = useSelector((state) => state.auth)
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' })
  const [localError, setLocalError] = useState(null)

  const next = params.get('next') || '/'

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLocalError(null)
    const result = await dispatch(register(form))
    if (register.fulfilled.match(result)) navigate(next, { replace: true })
    else setLocalError(extractError(result.payload))
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold text-gray-900">Create account</h1>
      <p className="mt-1 text-sm text-gray-600">Sign up to shop and track your orders.</p>
      {(localError || error) && <div className="mt-4"><ErrorState message={extractError(localError || error)} /></div>}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm font-semibold text-gray-700">
          Full name
          <input type="text" required autoComplete="name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal" />
        </label>
        <label className="block text-sm font-semibold text-gray-700">
          Email
          <input type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal" />
        </label>
        <label className="block text-sm font-semibold text-gray-700">
          Phone
          <input type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal" />
        </label>
        <label className="block text-sm font-semibold text-gray-700">
          Password
          <input type="password" required minLength="8" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal" />
          <span className="mt-1 block text-xs font-normal text-gray-500">At least 8 characters, not too common or similar to your email.</span>
        </label>
        <button type="submit" disabled={loading} className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50">
          {loading ? 'Creating account...' : 'Create account'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-gray-600">
        Already have an account? <Link to="/login" className="font-semibold text-red-600 hover:underline">Sign in</Link>
      </p>
    </div>
  )
}
