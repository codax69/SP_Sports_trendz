import { useEffect, useRef, useState } from 'react'

import { Link, useNavigate } from 'react-router-dom'

import { useDispatch, useSelector } from 'react-redux'

import { api, extractError } from '../api/client'
import Loading from '../components/Loading'
import { EmptyState, ErrorState } from '../components/StateViews'
import { usePageTitle } from '../hooks/usePageTitle'
import { fetchCart } from '../store/cartSlice'
import { formatPrice } from '../utils/format'
import { payWithRazorpay, paymentError } from '../utils/razorpay'

const blankAddress = {
  name: '', phone: '', address: '', city: '', state: '', pincode: '', country: 'India', is_default: false,
}

export default function Checkout() {
  usePageTitle('Checkout')
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const [addresses, setAddresses] = useState([])
  const [addressId, setAddressId] = useState(null)
  const [preview, setPreview] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('razorpay')
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [addressForm, setAddressForm] = useState(blankAddress)
  const [state, setState] = useState({ loading: true, error: null, submitting: false, actionError: null })
  const idempotencyKey = useRef(crypto.randomUUID?.() || `idem-${Date.now()}-${Math.random()}`)

  useEffect(() => {
    let active = true
    api.get('/addresses/')
      .then((res) => {
        if (!active) return
        setAddresses(res.data)
        setAddressId(res.data[0]?.id || null)
        if (res.data.length === 0) setShowAddressForm(true)
        setState((prev) => ({ ...prev, loading: false }))
      })
      .catch((error) => {
        if (active) setState({ loading: false, error: extractError(error) })
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!addressId) {
      setPreview(null)
      return
    }
    let active = true
    api.post('/checkout/preview/', { address_id: addressId })
      .then((res) => {
        if (active) setPreview(res.data)
      })
      .catch((error) => {
        if (active) setState((prev) => ({ ...prev, actionError: extractError(error) }))
      })
    return () => { active = false }
  }, [addressId])

  const saveAddress = async (event) => {
    event.preventDefault()
    setState((prev) => ({ ...prev, submitting: true, actionError: null }))
    try {
      const { data } = await api.post('/addresses/', addressForm)
      setAddresses((prev) => [data, ...prev])
      setAddressId(data.id)
      setShowAddressForm(false)
      setAddressForm(blankAddress)
    } catch (error) {
      setState((prev) => ({ ...prev, actionError: extractError(error) }))
    } finally {
      setState((prev) => ({ ...prev, submitting: false }))
    }
  }

  const handlePay = async () => {
    if (!addressId || !preview || state.submitting) return
    setState((prev) => ({ ...prev, submitting: true, actionError: null }))
    try {
      const { data: order } = await api.post('/orders/', {
        address_id: addressId,
        payment_method: paymentMethod,
        idempotency_key: idempotencyKey.current,
      })
      if (paymentMethod === 'cod') {
        await dispatch(fetchCart())
        navigate(`/orders/${order.order_number}/result?status=success`, { replace: true })
        return
      }
      try {
        await payWithRazorpay(order.order_number, { name: user?.full_name, email: user?.email, contact: user?.phone })
        idempotencyKey.current = crypto.randomUUID?.() || `idem-${Date.now()}-${Math.random()}`
        await dispatch(fetchCart())
        navigate(`/orders/${order.order_number}/result?status=success`, { replace: true })
      } catch (paymentErrorObj) {
        const message = paymentError(paymentErrorObj)
        const pending = /closed before completion|pending/i.test(message)
        navigate(`/orders/${order.order_number}/result?status=${pending ? 'pending' : 'failed'}&reason=${encodeURIComponent(message)}`, { replace: true })
      }
    } catch (error) {
      setState((prev) => ({ ...prev, actionError: extractError(error) }))
    } finally {
      setState((prev) => ({ ...prev, submitting: false }))
    }
  }

  if (state.loading) return <Loading label="Preparing checkout..." />
  if (state.error) return <ErrorState message={state.error} onRetry={() => window.location.reload()} />

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-gray-900">Checkout</h1>
      {state.actionError && <ErrorState message={state.actionError} />}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-900">Delivery address</h2>
              <button type="button" onClick={() => setShowAddressForm((v) => !v)} className="text-sm font-semibold text-red-600 hover:underline">
                {showAddressForm ? 'Cancel' : 'Add new address'}
              </button>
            </div>
            {addresses.length > 0 && (
              <div className="mt-4 space-y-2">
                {addresses.map((address) => (
                  <label key={address.id} className={`block cursor-pointer rounded-lg border p-3 text-sm ${addressId === address.id ? 'border-red-600 bg-red-50/40' : 'border-gray-200'}`}>
                    <div className="flex items-center gap-2">
                      <input type="radio" name="address" checked={addressId === address.id} onChange={() => setAddressId(address.id)} />
                      <span className="font-bold text-gray-900">{address.name}</span>
                      {address.is_default && <span className="rounded bg-gray-200 px-1.5 py-0.5 text-xs">Default</span>}
                    </div>
                    <p className="mt-1 pl-6 text-gray-600">{address.address}, {address.city}, {address.state} {address.pincode}, {address.country}</p>
                    <p className="pl-6 text-gray-600">{address.phone}</p>
                  </label>
                ))}
              </div>
            )}
            {showAddressForm && (
              <form onSubmit={saveAddress} className="mt-4 grid gap-3 rounded-lg border border-gray-200 p-4 sm:grid-cols-2">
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
                  Set as default
                </label>
                <button type="submit" disabled={state.submitting} className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-50 sm:col-span-2">
                  Save address
                </button>
              </form>
            )}
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="text-base font-bold text-gray-900">Payment method</h2>
            <div className="mt-4 space-y-2">
              <label className={`block cursor-pointer rounded-lg border p-3 text-sm ${paymentMethod === 'razorpay' ? 'border-red-600 bg-red-50/40' : 'border-gray-200'}`}>
                <div className="flex items-center gap-2 font-bold text-gray-900">
                  <input type="radio" name="payment" checked={paymentMethod === 'razorpay'} onChange={() => setPaymentMethod('razorpay')} />
                  Pay online (Razorpay)
                </div>
                <p className="pl-6 text-xs text-gray-600">UPI, cards and net banking. Stock is reserved for 15 minutes.</p>
              </label>
              <label className={`block cursor-pointer rounded-lg border p-3 text-sm ${paymentMethod === 'cod' ? 'border-red-600 bg-red-50/40' : 'border-gray-200'}`}>
                <div className="flex items-center gap-2 font-bold text-gray-900">
                  <input type="radio" name="payment" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                  Cash on Delivery
                </div>
                <p className="pl-6 text-xs text-gray-600">Pay when your order arrives.</p>
              </label>
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="text-base font-bold text-gray-900">Order summary</h2>
          {!preview ? (
            <p className="mt-3 text-sm text-gray-600">Select a delivery address to see the final total.</p>
          ) : (
            <>
              <div className="mt-4 space-y-2 text-sm text-gray-700">
                {preview.items.map((item) => (
                  <div key={`${item.variant_id}`} className="flex justify-between gap-2">
                    <span>{item.name} ({item.size}/{item.color}) × {item.quantity}</span>
                    <span className="shrink-0 font-medium">{formatPrice(item.total)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-1 border-t border-gray-200 pt-3 text-sm text-gray-700">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(preview.subtotal)}</span></div>
                <div className="flex justify-between"><span>Shipping</span><span>{formatPrice(preview.shipping_charge)}</span></div>
                <div className="flex justify-between"><span>Tax</span><span>{formatPrice(preview.tax_amount)}</span></div>
              </div>
              <div className="mt-3 flex justify-between border-t border-gray-200 pt-3 text-base font-extrabold text-gray-900">
                <span>Total payable</span>
                <span>{formatPrice(preview.total_amount)}</span>
              </div>
            </>
          )}
          <button
            type="button"
            disabled={state.submitting || !preview}
            onClick={handlePay}
            className="mt-5 w-full rounded-lg bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {state.submitting ? 'Processing...' : paymentMethod === 'cod' ? 'Place COD order' : `Pay ${preview ? formatPrice(preview.total_amount) : ''}`}
          </button>
          <p className="mt-2 text-center text-xs text-gray-500">Totals are calculated by the server. Payment is confirmed before showing success.</p>
          <div className="mt-3 text-center">
            <Link to="/cart" className="text-xs font-semibold text-gray-700 hover:underline">Back to cart</Link>
          </div>
        </aside>
      </div>
      {addresses.length === 0 && !showAddressForm && (
        <EmptyState title="Add a delivery address" description="You need an address before placing an order." />
      )}
    </div>
  )
}
