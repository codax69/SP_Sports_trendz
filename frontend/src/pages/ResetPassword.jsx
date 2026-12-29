import { useState } from 'react'

import { Link, useSearchParams } from 'react-router-dom'

import { api, extractError } from '../api/client'
import { ErrorState } from '../components/StateViews'
import { usePageTitle } from '../hooks/usePageTitle'

export default function ResetPassword() {
  usePageTitle('Reset password')
  const [params] = useSearchParams()
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const { data } = await api.post('/auth/password/reset/', {
        uid: params.get('uid') || '',
        token: params.get('token') || '',
        new_password: password,
      })
      setMessage(data.detail)
    } catch (err) {
      setError(extractError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold text-gray-900">Set a new password</h1>
      {error && <div className="mt-4"><ErrorState message={error} /></div>}
      {message ? (
        <div className="mt-4 space-y-3">
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800" role="status">{message}</p>
          <Link to="/login" className="inline-block text-sm font-semibold text-red-600 hover:underline">Sign in now</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-sm font-semibold text-gray-700">
            New password
            <input type="password" required minLength="8" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal" />
          </label>
          <button type="submit" disabled={submitting} className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50">
            {submitting ? 'Saving...' : 'Reset password'}
          </button>
        </form>
      )}
    </div>
  )
}
