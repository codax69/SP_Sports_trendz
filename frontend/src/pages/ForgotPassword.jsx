import { useState } from 'react'

import { Link, useSearchParams } from 'react-router-dom'

import { api, extractError } from '../api/client'
import { ErrorState } from '../components/StateViews'
import { usePageTitle } from '../hooks/usePageTitle'

export default function ForgotPassword() {
  usePageTitle('Forgot password')
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    setMessage('')
    try {
      const { data } = await api.post('/auth/password/forgot/', { email })
      setMessage(data.detail)
    } catch (err) {
      setError(extractError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold text-gray-900">Forgot password</h1>
      <p className="mt-1 text-sm text-gray-600">We will email you a link to set a new password.</p>
      {error && <div className="mt-4"><ErrorState message={error} /></div>}
      {message && <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800" role="status">{message}</p>}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm font-semibold text-gray-700">
          Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal" />
        </label>
        <button type="submit" disabled={submitting} className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50">
          {submitting ? 'Sending...' : 'Send reset link'}
        </button>
      </form>
      <Link to={`/login?next=${encodeURIComponent(params.get('next') || '/')}`} className="mt-4 inline-block text-sm text-red-600 hover:underline">Back to sign in</Link>
    </div>
  )
}
