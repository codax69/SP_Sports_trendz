import { api, extractError } from '../api/client'

const CHECKOUT_SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js'

function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(window.Razorpay)
    const script = document.createElement('script')
    script.src = CHECKOUT_SCRIPT
    script.async = true
    script.onload = () => resolve(window.Razorpay)
    script.onerror = () => reject(new Error('Could not load the payment gateway.'))
    document.body.appendChild(script)
  })
}

function openCheckout(options) {
  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      ...options,
      handler: (response) => resolve(response),
      modal: {
        ondismiss: () => reject(new Error('Payment window was closed before completion.')),
      },
    })
    rzp.on('payment.failed', (event) => {
      reject(new Error(event?.error?.description || 'Payment failed. Please retry.'))
    })
    rzp.open()
  })
}

export async function payWithRazorpay(orderNumber, prefill = {}) {
  const { data: gateway } = await api.post('/payments/create-order/', { order_number: orderNumber })
  const Razorpay = await loadRazorpayScript()
  if (!Razorpay) throw new Error('Could not load the payment gateway.')

  const payment = await openCheckout({
    key: gateway.key_id,
    amount: gateway.amount,
    currency: gateway.currency,
    name: 'SP Sports Trendz',
    description: `Order ${orderNumber}`,
    order_id: gateway.gateway_order_id,
    prefill,
    theme: { color: '#004e89' },
  })

  const { data: order } = await api.post('/payments/verify/', {
    order_number: orderNumber,
    gateway_order_id: payment.razorpay_order_id,
    gateway_payment_id: payment.razorpay_payment_id,
    signature: payment.razorpay_signature,
  })
  if (!order.payment_confirmed) {
    throw new Error('Payment is still pending confirmation.')
  }
  return order
}

export function paymentError(error) {
  return extractError(error, error?.message || 'Payment could not be completed.')
}
