import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { api, extractError } from '../api/client'
import Loading from '../components/Loading'
import {
  Button,
  ErrorAlert,
  Field,
  Panel,
  SuccessNotice,
  controlClass,
} from '../components/ui'
import { useAdminData } from '../hooks/useAdminData'
import { formatDate, formatMoney, safeHref } from '../utils/format'
import { ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES, labelFor } from '../utils/options'

export default function OrderDetail() {
  const { orderNumber } = useParams()
  const { data: order, loading, error, reload, setData } = useAdminData(
    `/admin/orders/${encodeURIComponent(orderNumber)}/`,
  )
  const [status, setStatus] = useState('')
  const [tracking, setTracking] = useState(null)
  const [busy, setBusy] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  async function runAction(key, request, successMessage) {
    setBusy(key)
    setActionError('')
    setNotice('')
    try {
      const response = await request()
      setData(response.data)
      setTracking(null)
      setNotice(successMessage)
    } catch (err) {
      setActionError(extractError(err, 'Unable to update order.'))
    } finally {
      setBusy('')
    }
  }

  if (loading && !order) return <Loading label="Loading order..." />
  if (error && !order) return <ErrorAlert onRetry={reload}>{error}</ErrorAlert>
  if (!order) return null

  const allowed = order.allowed_transitions || []
  const trackingHref = safeHref(order.tracking_url)

  const trackingValues = tracking || {
    courier_name: order.courier_name || '',
    tracking_number: order.tracking_number || '',
    tracking_url: order.tracking_url || '',
  }

  function updateTracking(field, value) {
    setTracking({ ...trackingValues, [field]: value })
  }

  function handleTrackingSubmit(event) {
    event.preventDefault()
    runAction(
      'tracking',
      () => api.put(`/admin/orders/${encodeURIComponent(orderNumber)}/tracking/`, trackingValues),
      'Shipment details updated.',
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/orders" className="font-medium text-primary underline underline-offset-2">
            Back to orders
          </Link>
          <h1 className="mt-2 font-heading text-3xl text-ink">{order.order_number}</h1>
          <p className="mt-1 text-sm text-muted">
            Placed {formatDate(order.created_at)} ·{' '}
            {labelFor(PAYMENT_METHODS, order.payment_method)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted">Total</p>
          <p className="font-heading text-2xl text-ink">{formatMoney(order.total_amount)}</p>
        </div>
      </div>

      <ErrorAlert>{actionError}</ErrorAlert>
      <SuccessNotice>{notice}</SuccessNotice>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <h2 className="font-heading text-xl text-ink">Status and payment</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4 border-b border-line pb-2">
              <dt className="text-muted">Order status</dt>
              <dd className="font-medium">{labelFor(ORDER_STATUSES, order.order_status)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2">
              <dt className="text-muted">Payment status</dt>
              <dd className="font-medium">{labelFor(PAYMENT_STATUSES, order.payment_status)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2">
              <dt className="text-muted">Stock restored</dt>
              <dd>{order.stock_restored ? 'Yes' : 'No'}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2">
              <dt className="text-muted">Subtotal / Shipping / Tax</dt>
              <dd>
                {formatMoney(order.subtotal)} / {formatMoney(order.shipping_charge)} /{' '}
                {formatMoney(order.tax_amount)}
              </dd>
            </div>
            {order.expires_at && (
              <div className="flex justify-between gap-4 border-b border-line pb-2">
                <dt className="text-muted">Reservation expires</dt>
                <dd>{formatDate(order.expires_at)}</dd>
              </div>
            )}
          </dl>

          {allowed.length > 0 && (
            <div className="mt-5 flex flex-wrap items-end gap-3">
              <Field label="Move order to" className="min-w-44">
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className={controlClass}
                >
                  <option value="">Select status</option>
                  {allowed.map((value) => (
                    <option key={value} value={value}>
                      {labelFor(ORDER_STATUSES, value)}
                    </option>
                  ))}
                </select>
              </Field>
              <Button
                disabled={!status || Boolean(busy)}
                onClick={() =>
                  runAction(
                    'status',
                    () =>
                      api.post(`/admin/orders/${encodeURIComponent(orderNumber)}/status/`, {
                        order_status: status,
                      }),
                    'Order status updated.',
                  ).then(() => setStatus(''))
                }
              >
                {busy === 'status' ? 'Updating...' : 'Update status'}
              </Button>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
            {order.is_cancellable && (
              <Button
                variant="danger"
                disabled={Boolean(busy)}
                onClick={() =>
                  runAction(
                    'cancel',
                    () => api.post(`/admin/orders/${encodeURIComponent(orderNumber)}/cancel/`),
                    'Order cancelled and stock restored.',
                  )
                }
              >
                {busy === 'cancel' ? 'Cancelling...' : 'Cancel order'}
              </Button>
            )}
            {order.payment_method === 'cod' &&
              order.payment_status === 'cod_pending' &&
              order.order_status === 'confirmed' && (
                <Button
                  disabled={Boolean(busy)}
                  onClick={() =>
                    runAction(
                      'cod',
                      () =>
                        api.post(`/admin/orders/${encodeURIComponent(orderNumber)}/mark-cod-paid/`),
                      'COD payment marked as paid.',
                    )
                  }
                >
                  {busy === 'cod' ? 'Updating...' : 'Mark COD paid'}
                </Button>
              )}
            {['paid', 'refund_required'].includes(order.payment_status) && (
              <Button
                variant="secondary"
                disabled={Boolean(busy)}
                onClick={() =>
                  runAction(
                    'refund',
                    () =>
                      api.post(`/admin/orders/${encodeURIComponent(orderNumber)}/mark-refunded/`),
                    'Order marked as refunded.',
                  )
                }
              >
                {busy === 'refund' ? 'Updating...' : 'Mark refunded'}
              </Button>
            )}
          </div>
        </Panel>

        <Panel>
          <h2 className="font-heading text-xl text-ink">Customer and address</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4 border-b border-line pb-2">
              <dt className="text-muted">Customer</dt>
              <dd>{order.user_name || '—'}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2">
              <dt className="text-muted">Email</dt>
              <dd>{order.user_email}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2">
              <dt className="text-muted">Ship to</dt>
              <dd className="text-right">
                {order.address_name}
                <br />
                {order.address_phone}
                <br />
                {order.address_line}, {order.address_city}, {order.address_state}{' '}
                {order.address_pincode}, {order.address_country}
              </dd>
            </div>
          </dl>

          <h3 className="mt-6 font-heading text-lg text-ink">Shipment details</h3>
          <form onSubmit={handleTrackingSubmit} className="mt-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Courier">
                <input
                  value={trackingValues.courier_name}
                  onChange={(event) => updateTracking('courier_name', event.target.value)}
                  className={controlClass}
                />
              </Field>
              <Field label="Tracking number">
                <input
                  value={trackingValues.tracking_number}
                  onChange={(event) => updateTracking('tracking_number', event.target.value)}
                  className={controlClass}
                />
              </Field>
            </div>
            <Field label="Tracking URL">
              <input
                type="url"
                value={trackingValues.tracking_url}
                onChange={(event) => updateTracking('tracking_url', event.target.value)}
                className={controlClass}
                placeholder="https://..."
              />
            </Field>
            <Button type="submit" variant="secondary" disabled={Boolean(busy)}>
              {busy === 'tracking' ? 'Saving...' : 'Save shipment details'}
            </Button>
          </form>
          {trackingHref && (
            <p className="mt-3 text-sm">
              <a
                href={trackingHref}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-primary underline underline-offset-2"
              >
                Open tracking link
              </a>
            </p>
          )}
        </Panel>
      </div>

      <Panel>
        <h2 className="font-heading text-xl text-ink">Items</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="py-2 pr-3 font-medium">Product</th>
                <th className="py-2 pr-3 font-medium">SKU</th>
                <th className="py-2 pr-3 font-medium">Variant</th>
                <th className="py-2 pr-3 font-medium">Quantity</th>
                <th className="py-2 pr-3 font-medium">Unit price</th>
                <th className="py-2 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id} className="border-b border-line last:border-0">
                  <td className="py-2 pr-3 font-medium">{item.name}</td>
                  <td className="py-2 pr-3 text-muted">{item.sku}</td>
                  <td className="py-2 pr-3 text-muted">
                    {item.size} / {item.color}
                  </td>
                  <td className="py-2 pr-3">{item.quantity}</td>
                  <td className="py-2 pr-3">{formatMoney(item.unit_price)}</td>
                  <td className="py-2">{formatMoney(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {order.payments?.length > 0 && (
        <Panel>
          <h2 className="font-heading text-xl text-ink">Payment attempts</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th className="py-2 pr-3 font-medium">Gateway order</th>
                  <th className="py-2 pr-3 font-medium">Payment ID</th>
                  <th className="py-2 pr-3 font-medium">Amount</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {order.payments.map((payment) => (
                  <tr key={payment.id} className="border-b border-line last:border-0">
                    <td className="py-2 pr-3 text-muted">{payment.gateway_order_id || '—'}</td>
                    <td className="py-2 pr-3 text-muted">{payment.gateway_payment_id || '—'}</td>
                    <td className="py-2 pr-3">{formatMoney(payment.amount)}</td>
                    <td className="py-2 pr-3">{labelFor(PAYMENT_STATUSES, payment.status)}</td>
                    <td className="py-2 text-muted">{formatDate(payment.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  )
}
