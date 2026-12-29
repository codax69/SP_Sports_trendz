import { useParams } from 'react-router-dom'

import { usePageTitle } from '../hooks/usePageTitle'

const PAGES = {
  privacy: {
    title: 'Privacy policy',
    sections: [
      ['What we collect', 'We collect your name, email, phone, delivery addresses and order details so we can process and deliver your orders.'],
      ['How we use it', 'Your information is used to confirm orders, send order emails, handle support requests and improve the store. We never sell your personal data.'],
      ['Payments', 'Online payments are processed by Razorpay. We do not store card numbers, UPI PINs or banking credentials.'],
      ['Your rights', 'You can update your profile and addresses from your account page. Contact us to request data deletion.'],
    ],
  },
  terms: {
    title: 'Terms of service',
    sections: [
      ['Orders', 'All prices and totals are shown by the server in INR. An order is confirmed only after payment is captured or after a COD order is placed.'],
      ['Stock', 'Stock is reserved when the order is created. Unpaid online orders expire after 15 minutes and reserved stock is released.'],
      ['Delivery', 'Delivery times and shipping charges are shown at checkout.'],
    ],
  },
  returns: {
    title: 'Returns and refunds',
    sections: [
      ['Cancellations', 'You can cancel an order from your order page before it is packed. Cancelled orders restore stock.'],
      ['Returns', 'Contact support within 7 days of delivery with your order number and photos. Returns are reviewed manually by the store owner.'],
      ['Refunds', 'Approved online refunds are processed through the Razorpay dashboard. COD refunds are settled by bank transfer.'],
    ],
  },
  shipping: {
    title: 'Shipping policy',
    sections: [
      ['Processing', 'Confirmed orders are packed and handed to our delivery partner. Tracking details are added to your order page once shipped.'],
      ['Charges', 'Shipping charges and any free-shipping threshold are calculated at checkout and shown before payment.'],
      ['COD', 'Cash on Delivery is available on eligible pincodes and order amounts.'],
    ],
  },
  contact: {
    title: 'Contact us',
    sections: [
      ['Support', 'Email support@myclothes.local with your order number for help with orders, returns or payments.'],
      ['Hours', 'Monday to Saturday, 10:00–18:00 IST.'],
    ],
  },
}

export default function StaticPage() {
  const { slug } = useParams()
  const page = PAGES[slug]
  usePageTitle(page?.title || 'Information')

  if (!page) {
    return <h1 className="text-2xl font-extrabold text-gray-900">Page not found</h1>
  }

  return (
    <article className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold text-gray-900">{page.title}</h1>
      <div className="mt-6 space-y-5">
        {page.sections.map(([heading, body]) => (
          <section key={heading}>
            <h2 className="text-base font-bold text-gray-900">{heading}</h2>
            <p className="mt-1 text-sm leading-relaxed text-gray-600">{body}</p>
          </section>
        ))}
      </div>
    </article>
  )
}
