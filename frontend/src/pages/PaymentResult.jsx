import { useCallback, useEffect, useState } from 'react'

import { Link, useParams, useSearchParams } from 'react-router-dom'

import { useDispatch, useSelector } from 'react-redux'

import { api, extractError } from '../api/client'
import Loading from '../components/Loading'
import { ErrorState } from '../components/StateViews'
import { usePageTitle } from '../hooks/usePageTitle'
import { fetchCart } from '../store/cartSlice'
import { formatPrice, readableStatus } from '../utils/format'
import { payWithRazorpay, paymentError } from '../utils/razorpay'

export default function PaymentResult() {
  usePageTitle('Payment result')
  const { orderNumber } = useParams()
  const [params] = useSearchParams()
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)
  const [order, setOrder] = useState(null)
  const [state, setState] = useState({ loading: true, error: null, retrying: false, retryError: null })

  const loadOrder = useCallback(async () => {
    try {
      const { data } = await api.get(`/orders/${orderNumber}/`)
      setOrder(data)
      setState((prev) => ({ ...prev, loading: false, error: null }))
      return data
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: extractError(error) }))
      return null
    }
  }, [orderNumber])

  useEffect(() => {
    loadOrder()
  }, [loadOrder])

  const initialStatus = params.get('status')
  const needsPolling = order && order.order_status === 'pending_payment' && initialStatus !== 'failed'

  useEffect(() => {
    if (!needsPolling) return undefined
    let attempts = 0
    const timer = setInterval(async () => {
      attempts += 1
      const data = await loadOrder()
      if (data?.order_status !== 'pending_payment' || attempts >= 6) {
        clearInterval(timer)
      }
    }, 5000)
    return () => clearInterval(timer)
  }, [needsPolling, loadOrder])

  const handleRetry = async () => {
    setState((prev) => ({ ...prev, retrying: true, retryError: null }))
    try {
      await payWithRazorpay(orderNumber, {
        name: user?.full_name,
        email: user?.email,
        contact: user?.phone,
      })
      await dispatch(fetchCart())
      await loadOrder()
    } catch (error) {
      setState((prev) => ({ ...prev, retryError: paymentError(error) }))
    } finally {
      setState((prev) => ({ ...prev, retrying: false }))
    }
  }

  if (state.loading) return <Loading label="Checking payment status..." />
  if (state.error) return <ErrorState message={state.error} onRetry={loadOrder} />
  if (!order) return null

  const confirmed = order.order_status !== 'pending_payment' && order.order_status !== 'cancelled'
  const pending = order.order_status === 'pending_payment'
  const canRetry = pending && order.payment_method === 'razorpay'

  return (
    <div className="mx-auto max-w-xl space-y-5 rounded-2xl border border-gray-200 bg-white p-6 text-center sm:p-8">
      <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl font-bold ${confirmed ? 'bg-green-100 text-green-700' : pending ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
        {confirmed ? '✓' : pending ? '…' : '!'}
      </div>
      <h1 className="text-2xl font-extrabold text-gray-900">
        {confirmed ? 'Payment successful' : pending ? 'Payment pending' : 'Order could not be completed'}
      </h1>
      <p className="text-sm text-gray-600">
        {confirmed
          ? `Order ${order.order_number} is confirmed. A confirmation email has been sent.`
          : pending
            ? 'We are still confirming your payment with the gateway. This page will update automatically.'
            : params.get('reason') || 'You can retry the payment or place a new order.'}
      </p>
      <dl className="grid grid-cols-2 gap-3 rounded-xl bg-gray-50 p-4 text-left text-sm">
        <div><dt className="text-xs text-gray-500">Order</dt><dd className="font-bold text-gray-900">{order.order_number}</dd></div>
        <div><dt className="text-xs text-gray-500">Total</dt><dd className="font-bold text-gray-900">{formatPrice(order.total_amount)}</dd></div>
        <div><dt className="text-xs text-gray-500">Status</dt><dd className="font-semibold text-gray-900">{readableStatus(order.order_status)}</dd></div>
        <div><dt className="text-xs text-gray-500">Payment</dt><dd className="font-semibold text-gray-900">{readableStatus(order.payment_status)}</dd></div>
      </dl>
      {state.retryError && <ErrorState message={state.retryError} />}
      <div className="flex flex-wrap justify-center gap-3">
        {canRetry && (
          <button type="button" disabled={state.retrying} onClick={handleRetry} className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50">
            {state.retrying ? 'Retrying...' : 'Retry payment'}
          </button>
        )}
        <Link to={`/orders/${order.order_number}`} className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50">
          View order
        </Link>
        <Link to="/products" className="rounded-lg px-5 py-2.5 text-sm font-semibold text-red-600 hover:underline">Continue shopping</Link>
      </div>
    </div>
  )
}
