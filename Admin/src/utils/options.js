export const ORDER_STATUSES = [
  ['pending_payment', 'Pending Payment'],
  ['confirmed', 'Confirmed'],
  ['packed', 'Packed'],
  ['shipped', 'Shipped'],
  ['delivered', 'Delivered'],
  ['cancelled', 'Cancelled'],
]

export const PAYMENT_STATUSES = [
  ['pending', 'Pending'],
  ['cod_pending', 'COD Pending'],
  ['paid', 'Paid'],
  ['failed', 'Failed'],
  ['refund_required', 'Refund Required'],
  ['refunded', 'Refunded'],
]

export const PAYMENT_METHODS = [
  ['razorpay', 'Razorpay'],
  ['cod', 'Cash on Delivery'],
]

export function labelFor(options, value) {
  return options.find(([key]) => key === value)?.[1] || String(value || '—').replace(/_/g, ' ')
}
