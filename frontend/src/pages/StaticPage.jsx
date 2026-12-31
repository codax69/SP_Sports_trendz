import { Link, useParams } from "react-router-dom";

import PageHeader from "../components/PageHeader";
import { usePageTitle } from "../hooks/usePageTitle";

const PAGES = {
  privacy: {
    title: "Privacy policy",
    subtitle: "How SP Sports Trendz handles your personal and order details.",
    sections: [
      [
        "What we collect",
        "We collect your name, email, phone, delivery addresses and order details so we can process and deliver your orders.",
      ],
      [
        "How we use it",
        "Your information is used to confirm orders, send order emails, handle support requests and improve the store. We never sell your personal data.",
      ],
      [
        "Payments",
        "Online payments are processed by Razorpay. We do not store card numbers, UPI PINs or banking credentials.",
      ],
      [
        "Your rights",
        "You can update your profile and addresses from your account page. Contact us to request data deletion.",
      ],
    ],
  },
  terms: {
    title: "Terms",
    subtitle: "Ordering, stock reservation, and delivery terms.",
    sections: [
      [
        "Orders",
        "All prices and totals are shown by the server in INR. An order is confirmed only after payment is captured or after a COD order is placed.",
      ],
      [
        "Stock",
        "Stock is reserved when the order is created. Unpaid online orders expire after 15 minutes and reserved stock is released.",
      ],
      [
        "Delivery",
        "Delivery times and shipping charges are shown at checkout.",
      ],
    ],
  },
  returns: {
    title: "Returns",
    subtitle: "Cancellations, return windows, and refund handling.",
    sections: [
      [
        "Cancellations",
        "You can cancel an order from your order page before it is packed. Cancelled orders restore stock.",
      ],
      [
        "Returns",
        "Contact support within 7 days of delivery with your order number and photos. Returns are reviewed manually by the store owner.",
      ],
      [
        "Refunds",
        "Approved online refunds are processed through the Razorpay dashboard. COD refunds are settled by bank transfer.",
      ],
    ],
  },
  shipping: {
    title: "Shipping policy",
    subtitle: "Processing times, charges, and Cash on Delivery eligibility.",
    sections: [
      [
        "Processing",
        "Confirmed orders are packed and handed to our delivery partner. Tracking details are added to your order page once shipped.",
      ],
      [
        "Charges",
        "Shipping charges and any free-shipping threshold are calculated at checkout and shown before payment.",
      ],
      [
        "COD",
        "Cash on Delivery is available on eligible pincodes and order amounts.",
      ],
    ],
  },
  contact: {
    title: "Contact us",
    subtitle: "Support hours and how to reach our team.",
    sections: [
      [
        "Support",
        "Email support@spsportstrendz.local with your order number for help with orders, returns or payments.",
      ],
      ["Hours", "Monday to Saturday, 10:00–18:00 IST."],
    ],
  },
};

function toAnchor(heading) {
  return heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function StaticPage({ pageKey }) {
  const { slug } = useParams();
  const key = pageKey || slug;
  const page = PAGES[key];
  usePageTitle(page?.title || "Information");

  if (!page) {
    return (
      <div>
        <PageHeader
          tone="ink"
          title="Page not found"
          subtitle="The information page you requested is unavailable."
        />
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center bg-ink px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary"
          >
            Go home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        tone="ink"
        title={page.title}
        subtitle={page.subtitle}
        breadcrumbs={[{ label: "Home", to: "/" }, { label: page.title }]}
      />

      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-8">
        <nav
          aria-label="On this page"
          className="lg:sticky lg:top-24 lg:self-start"
        >
          <p className="font-accent text-xs uppercase tracking-[0.16em] text-muted">
            Sections
          </p>
          <ul className="mt-3 space-y-2 border-t border-ink/15 pt-3 text-sm">
            {page.sections.map(([heading]) => (
              <li key={heading}>
                <a
                  href={`#${toAnchor(heading)}`}
                  className="block py-1 text-muted transition-colors hover:text-ink focus-visible:outline-primary"
                >
                  {heading}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <article className="max-w-prose space-y-8">
          {page.sections.map(([heading, body]) => (
            <section
              key={heading}
              id={toAnchor(heading)}
              className="scroll-mt-24 border-b border-ink/12 pb-8 last:border-b-0"
            >
              <h2 className="font-heading text-lg font-bold text-ink sm:text-xl">
                {heading}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted">
                {body}
              </p>
            </section>
          ))}

          {key !== "contact" && (
            <div className="border border-ink/15 bg-surface-elevated p-5 sm:p-6">
              <p className="text-sm font-semibold text-ink">
                Need help with an order?
              </p>
              <p className="mt-1 text-sm text-muted">
                Reach our support team with your order number.
              </p>
              <Link
                to="/contact"
                className="mt-4 inline-flex min-h-10 items-center border border-ink px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-white focus-visible:outline-primary"
              >
                Contact support
              </Link>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
