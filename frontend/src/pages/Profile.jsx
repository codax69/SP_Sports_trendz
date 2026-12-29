import { useEffect, useState } from 'react'

import { api, extractError } from '../api/client'
import Loading from '../components/Loading'
import { ErrorState } from '../components/StateViews'
import { usePageTitle } from '../hooks/usePageTitle'
import { updateProfile } from '../store/authSlice'
import { useDispatch, useSelector } from 'react-redux'

const blankAddress = {
  name: '', phone: '', address: '', city: '', state: '', pincode: '', country: 'India', is_default: false,
}

export default function Profile() {
  usePageTitle('Profile')
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)
  const [profile, setProfile] = useState({ full_name: '', email: '', phone: '' })
  const [addresses, setAddresses] = useState([])
  const [addressForm, setAddressForm] = useState(blankAddress)
  const [editingId, setEditingId] = useState(null)
  const [state, setState] = useState({ loading: true, error: null, message: '', actionError: null, saving: false })

  useEffect(() => {
    if (user) {
      setProfile({ full_name: user.full_name || '', email: user.email || '', phone: user.phone || '' })
    }
    let active = true
    api.get('/addresses/')
      .then((res) => {
        if (active) {
          setAddresses(res.data)
          setState((prev) => ({ ...prev, loading: false }))
        }
      })
      .catch((error) => {
        if (active) setState({ loading: false, error: extractError(error) })
      })
    return () => { active = false }
  }, [user])

  const saveProfile = async (event) => {
    event.preventDefault()
    setState((prev) => ({ ...prev, saving: true, message: '', actionError: null }))
    const result = await dispatch(updateProfile({ full_name: profile.full_name, phone: profile.phone }))
    setState((prev) => ({
      ...prev,
      saving: false,
      message: updateProfile.fulfilled.match(result) ? 'Profile updated.' : '',
      actionError: updateProfile.fulfilled.match(result) ? null : extractError(result.payload),
    }))
  }

  const startEdit = (address) => {
    setEditingId(address.id)
    setAddressForm({
      name: address.name, phone: address.phone, address: address.address,
      city: address.city, state: address.state, pincode: address.pincode,
      country: address.country, is_default: address.is_default,
    })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setAddressForm(blankAddress)
  }

  const saveAddress = async (event) => {
    event.preventDefault()
    setState((prev) => ({ ...prev, saving: true, actionError: null }))
    try {
      if (editingId) {
        const { data } = await api.put(`/addresses/${editingId}/`, addressForm)
        setAddresses((prev) => prev.map((a) => (a.id === editingId ? data : a)))
        if (addressForm.is_default) {
          setAddresses((prev) => prev.map((a) => (a.id === editingId ? data : { ...a, is_default: false })))
        }
      } else {
        const { data } = await api.post('/addresses/', addressForm)
        setAddresses((prev) => [data, ...prev.map((a) => (addressForm.is_default ? { ...a, is_default: false } : a))])
      }
      cancelEdit()
    } catch (error) {
      setState((prev) => ({ ...prev, actionError: extractError(error) }))
    } finally {
      setState((prev) => ({ ...prev, saving: false }))
    }
  }

  const deleteAddress = async (id) => {
    try {
      await api.delete(`/addresses/${id}/`)
      setAddresses((prev) => prev.filter((a) => a.id !== id))
    } catch (error) {
      setState((prev) => ({ ...prev, actionError: extractError(error) }))
    }
  }

  if (state.loading) return <Loading label="Loading profile..." />
  if (state.error) return <ErrorState message={state.error} onRetry={() => window.location.reload()} />

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-gray-900">Your profile</h1>
      {state.message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800" role="status">{state.message}</p>}
      {state.actionError && <ErrorState message={state.actionError} />}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="text-base font-bold text-gray-900">Account details</h2>
        <form onSubmit={saveProfile} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold text-gray-700">Full name
            <input required value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" />
          </label>
          <label className="text-xs font-semibold text-gray-700">Email
            <input type="email" value={profile.email} disabled className="mt-1 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-normal text-gray-500" />
          </label>
          <label className="text-xs font-semibold text-gray-700">Phone
            <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" />
          </label>
          <div className="flex items-end">
            <button type="submit" disabled={state.saving} className="rounded-lg bg-gray-900 px-5 py-2 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-50">
              Save profile
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-900">Saved addresses</h2>
          {editingId && <button type="button" onClick={cancelEdit} className="text-sm font-semibold text-red-600 hover:underline">Cancel edit</button>}
        </div>
        <div className="mt-4 space-y-3">
          {addresses.map((address) => (
            <div key={address.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-gray-200 p-3 text-sm">
              <div>
                <p className="font-bold text-gray-900">{address.name} {address.is_default && <span className="rounded bg-gray-200 px-1.5 py-0.5 text-xs font-semibold">Default</span>}</p>
                <p className="text-gray-600">{address.address}, {address.city}, {address.state} {address.pincode}, {address.country}</p>
                <p className="text-gray-600">{address.phone}</p>
              </div>
              <div className="flex gap-3 text-xs font-semibold">
                <button type="button" onClick={() => startEdit(address)} className="text-gray-900 hover:underline">Edit</button>
                <button type="button" onClick={() => deleteAddress(address.id)} className="text-red-600 hover:underline">Delete</button>
              </div>
            </div>
          ))}
          {addresses.length === 0 && <p className="text-sm text-gray-600">No saved addresses yet.</p>}
        </div>

        <form onSubmit={saveAddress} className="mt-5 grid gap-3 rounded-lg border border-gray-200 p-4 sm:grid-cols-2">
          <h3 className="font-bold text-gray-900 sm:col-span-2">{editingId ? 'Edit address' : 'Add address'}</h3>
          <label className="text-xs font-semibold text-gray-700">Name
            <input required value={addressForm.name} onChange={(e) => setAddressForm({ ...addressForm, name: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" />
          </label>
          <label className="text-xs font-semibold text-gray-700">Phone
            <input required value={addressForm.phone} onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" />
          </label>
          <label className="text-xs font-semibold text-gray-700 sm:col-span-2">Address
            <textarea required rows="2" value={addressForm.address} onChange={(e) => setAddressForm({ ...addressForm, address: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" />
          </label>
          <label className="text-xs font-semibold text-gray-700">City
            <input required value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" />
          </label>
          <label className="text-xs font-semibold text-gray-700">State
            <input required value={addressForm.state} onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" />
          </label>
          <label className="text-xs font-semibold text-gray-700">Pincode
            <input required value={addressForm.pincode} onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" />
          </label>
          <label className="text-xs font-semibold text-gray-700">Country
            <input required value={addressForm.country} onChange={(e) => setAddressForm({ ...addressForm, country: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" />
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700 sm:col-span-2">
            <input type="checkbox" checked={addressForm.is_default} onChange={(e) => setAddressForm({ ...addressForm, is_default: e.target.checked })} />
            Default address
          </label>
          <button type="submit" disabled={state.saving} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50 sm:col-span-2">
            {state.saving ? 'Saving...' : editingId ? 'Update address' : 'Save address'}
          </button>
        </form>
      </section>
    </div>
  )
}
