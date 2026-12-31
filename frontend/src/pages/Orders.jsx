import { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import { api, extractError } from "../api/client";
import { ChevronRightIcon, PackageIcon } from "../components/Icons";
import Loading from "../components/Loading";
import PageHeader from "../components/PageHeader";
import { EmptyState, ErrorState } from "../components/StateViews";
import StatusBadge from "../components/StatusBadge";
import { usePageTitle } from "../hooks/usePageTitle";
import { formatDate, formatPrice, readableStatus } from "../utils/format";

export default function Orders() {
  usePageTitle("Orders");
  const [orders, setOrders] = useState([]);
  const [state, setState] = useState({ loading: true, error: null });
  const [requestKey, setRequestKey] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .get("/orders/")
      .then((response) => {
        if (!active) return;
        setOrders(response.data.results || response.data);
        setState({ loading: false, error: null });
      })
      .catch((error) => {
        if (active) setState({ loading: false, error: extractError(error) });
      });
    return () => {
      active = false;
    };
  }, [requestKey]);

  const retryOrders = () => {
    setState({ loading: true, error: null });
    setRequestKey((value) => value + 1);
  };

  return (
    <div>
      <PageHeader
        tone="ink"
        title="Your orders"
        subtitle="Track order progress, payments, and delivery details."
        breadcrumbs={[{ label: "Home", to: "/" }, { label: "Orders" }]}
        action={
          <Link
            to="/products"
            className="font-accent text-xs uppercase tracking-[0.14em] text-white/85 hover:text-atomic-tangerine focus-visible:outline-white"
          >
            Shop all →
          </Link>
        }
      />

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        {state.loading && <Loading variant="list" label="Loading orders..." />}
        {state.error && (
          <ErrorState message={state.error} onRetry={retryOrders} />
        )}
        {!state.loading &&
          !state.error &&
          (orders.length === 0 ? (
            <EmptyState
              icon={<PackageIcon className="h-5 w-5" />}
              title="No orders yet"
              description="When you place an order, you can track fulfillment and payment status here."
              action={
                <Link
                  to="/products"
                  className="inline-flex min-h-11 items-center bg-atomic-tangerine-300 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-atomic-tangerine-200"
                >
                  Shop now
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <Link
                  key={order.id}
                  to={`/orders/${order.order_number}`}
                  className="group block border border-ink/15 bg-surface-elevated p-5 transition-colors hover:border-ink focus-visible:outline-primary"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center border border-ink/15 bg-surface-muted text-ink">
                        <PackageIcon className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="font-body text-base font-bold text-ink tabular-nums">
                          {order.order_number}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {formatDate(order.created_at)}
                        </p>
                        <p className="mt-2 text-xs text-muted">
                          {order.items.length}{" "}
                          {order.items.length === 1 ? "item" : "items"} ·{" "}
                          {readableStatus(order.payment_method)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-start gap-2 sm:items-end">
                      <span className="text-base font-bold text-ink tabular-nums">
                        {formatPrice(order.total_amount)}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={order.order_status} />
                        <StatusBadge status={order.payment_status} />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-1 border-t border-ink/10 pt-3 font-accent text-[0.68rem] uppercase tracking-[0.14em] text-muted transition-colors group-hover:text-ink">
                    <span>View details</span>
                    <ChevronRightIcon className="h-3.5 w-3.5" />
                  </div>
                </Link>
              ))}
            </div>
          ))}
      </div>
    </div>
  );
}
