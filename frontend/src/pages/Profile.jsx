import { useEffect, useState } from 'react'

import { Link } from 'react-router-dom'

import { useDispatch, useSelector } from 'react-redux'

import { api, extractError } from '../api/client'
import AddressForm from '../components/AddressForm'
import { CheckIcon, MapPinIcon } from '../components/Icons'
import Loading from '../components/Loading'
import PageHeader from '../components/PageHeader'
import { ErrorState } from '../components/StateViews'
import { useGsapButton } from '../hooks/useGsapButton'
import { usePageTitle } from '../hooks/usePageTitle'
import { updateProfile } from '../store/authSlice'

const blankAddress = {
  name: '', phone: '', address: '', city: '', state: '', pincode: '', country: 'India', is_default: false,
}

const INPUT_CLASS =
  'mt-1.5 min-h-11 w-full border border-ink/25 bg-surface-elevated px-3 py-2 text-sm text-ink transition-colors focus:border-primary focus-visible:outline-primary'

export default function Profile() {
  usePageTitle('Profile')
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)
  const [profile, setProfile] = useState({ full_name: '', email: '', phone: '' })
  const [addresses, setAddresses] = useState([])
  const [addressForm, setAddressForm] = useState(blankAddress)
  const [editingId, setEditingId] = useState(null)
  const [addressRequestKey, setAddressRequestKey] = useState(0)
  const [state, setState] = useState({ loading: true, error: null, message: '', actionError: null, saving: false })
  const saveProfileRef = useGsapButton({ hoverScale: 1.015 })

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
  }, [user, addressRequestKey])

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
        setAddresses((prev) => prev.map((a) => (a.id === editingId ? data : (addressForm.is_default ? { ...a, is_default: false } : a))))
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

  if (state.loading) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Loading variant="list" label="Loading profile..." />
      </div>
    )
  }
  if (state.error) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <ErrorState
          message={state.error}
          onRetry={() => {
            setState((prev) => ({ ...prev, loading: true, error: null }))
            setAddressRequestKey((value) => value + 1)
          }}
        />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        tone="ink"
        title="Your profile"
        subtitle="Manage your account details and saved delivery addresses."
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Profile' },
        ]}
        action={(
          <Link to="/orders" className="font-accent text-xs uppercase tracking-[0.14em] text-white/85 hover:text-atomic-tangerine focus-visible:outline-white">
            View orders →
          </Link>
        )}
      />

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      {state.message && (
        <div role="status" className="mb-6 flex items-center gap-2.5 border border-success/35 bg-baltic-blue-900/40 p-4 text-sm text-steel-azure-300">
          <CheckIcon className="h-4 w-4 shrink-0 text-primary" />
          <span>{state.message}</span>
        </div>
      )}
      {state.actionError && <div className="mb-6"><ErrorState message={state.actionError} /></div>}

      <div className="space-y-8">
        <section className="border border-ink/15 bg-surface-elevated p-5 sm:p-6" aria-labelledby="account-details-heading">
          <h2 id="account-details-heading" className="font-heading border-b border-ink/12 pb-4 text-lg font-bold text-ink">
            Account details
          </h2>
          <form onSubmit={saveProfile} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="profile-full-name" className="block text-sm font-semibold text-ink">
                Full name
              </label>
              <input
                id="profile-full-name"
                name="full_name"
                type="text"
                required
                autoComplete="name"
                value={profile.full_name}
                onChange={(event) => setProfile({ ...profile, full_name: event.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-sm font-semibold text-ink">
                Email
              </label>
              <input
                id="profile-email"
                name="email"
                type="email"
                value={profile.email}
                disabled
                className="mt-1.5 min-h-11 w-full border border-ink/12 bg-surface-muted px-3 py-2 text-sm text-muted"
              />
            </div>

            <div>
              <label htmlFor="profile-phone" className="block text-sm font-semibold text-ink">
                Phone
              </label>
              <input
                id="profile-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={profile.phone}
                onChange={(event) => setProfile({ ...profile, phone: event.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <button
                ref={saveProfileRef}
                type="submit"
                disabled={state.saving}
                aria-busy={state.saving}
                className="inline-flex min-h-11 items-center bg-atomic-tangerine-300 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-atomic-tangerine-200 focus-visible:outline-primary disabled:opacity-60 motion-reduce:transition-none"
              >
                {state.saving ? 'Saving...' : 'Save profile'}
              </button>
            </div>
          </form>
        </section>

        <section className="space-y-6" aria-labelledby="saved-addresses-heading">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 pb-3">
            <div className="flex items-center gap-2.5">
              <MapPinIcon className="h-5 w-5 text-ink" />
              <h2 id="saved-addresses-heading" className="font-heading text-lg font-bold text-ink">
                Saved addresses
              </h2>
            </div>
            {editingId && (
              <button type="button" onClick={cancelEdit} className="text-sm font-semibold text-primary hover:underline">
                Cancel edit
              </button>
            )}
          </div>

          {addresses.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {addresses.map((address) => (
                <div
                  key={address.id}
                  className="flex flex-col justify-between border border-ink/15 bg-surface-elevated p-5 text-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-ink">{address.name}</p>
                      {address.is_default && (
                        <span className="border border-ink/25 bg-surface-muted px-2 py-0.5 font-accent text-[0.62rem] uppercase tracking-[0.12em] text-ink">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="mt-2 leading-relaxed text-muted">
                      {address.address}, {address.city}, {address.state} {address.pincode}, {address.country}
                    </p>
                    <p className="mt-1 text-muted">{address.phone}</p>
                  </div>

                  <div className="mt-4 flex gap-4 border-t border-ink/10 pt-3 font-accent text-[0.7rem] uppercase tracking-[0.12em]">
                    <button type="button" onClick={() => startEdit(address)} className="text-ink hover:underline">
                      Edit
                    </button>
                    <button type="button" onClick={() => deleteAddress(address.id)} className="text-danger hover:underline">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">No saved addresses yet.</p>
          )}

          <AddressForm
            title={editingId ? 'Edit address' : 'Add address'}
            idPrefix="profile-address"
            value={addressForm}
            onChange={setAddressForm}
            onSubmit={saveAddress}
            onCancel={editingId ? cancelEdit : undefined}
            submitting={state.saving}
            submitLabel={editingId ? 'Update address' : 'Save address'}
          />
        </section>
      </div>
      </div>
    </div>
  )
}
