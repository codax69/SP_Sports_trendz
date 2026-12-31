import Button from '../components/Button'

import { useCallback, useEffect, useState } from "react";

import { Link, useParams } from "react-router-dom";

import { api, extractError } from "../api/client";
import { AlertIcon, CheckIcon, TruckIcon } from "../components/Icons";
import Loading from "../components/Loading";
import PageHeader from "../components/PageHeader";
import ProductImage from "../components/ProductImage";
import { ErrorState } from "../components/StateViews";
import StatusBadge from "../components/StatusBadge";
import { useGsapButton } from "../hooks/useGsapButton";
import { usePageTitle } from "../hooks/usePageTitle";
import {
  formatDate,
  formatPrice,
  getSafeExternalUrl,
  readableStatus,
} from "../utils/format";

const STEPS = [
  "pending_payment",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
];

export default function OrderDetail() {
  const { orderNumber } = useParams();
  const [order, setOrder] = useState(null);
  const [state, setState] = useState({
    loading: true,
    error: null,
    actionError: null,
    cancelling: false,
  });
  const payBtnRef = useGsapButton({ hoverScale: 1.015 });

  usePageTitle(orderNumber ? `Order ${orderNumber}` : "Order");

  const loadOrder = useCallback(async () => {
    try {
      const { data } = await api.get(`/orders/${orderNumber}/`);
      setOrder(data);
      setState((prev) => ({ ...prev, loading: false, error: null }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: extractError(error),
      }));
    }
  }, [orderNumber]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancel = async () => {
    setState((prev) => ({ ...prev, cancelling: true, actionError: null }));
    try {
      await api.post(`/orders/${orderNumber}/cancel/`, {});
      await loadOrder();
    } catch (error) {
      setState((prev) => ({ ...prev, actionError: extractError(error) }));
    } finally {
      setState((prev) => ({ ...prev, cancelling: false }));
    }
  };

  if (state.loading) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Loading variant="list" label="Loading order..." />
      </div>
    );
  }
  if (state.error) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <ErrorState message={state.error} onRetry={loadOrder} />
      </div>
    );
  }
  if (!order) return null;

  const currentStep = STEPS.indexOf(order.order_status);
  const trackingUrl = getSafeExternalUrl(order.tracking_url);

  return (
    <div>
      <PageHeader
        tone="ink"
        title={`Order ${order.order_number}`}
        subtitle={`Placed ${formatDate(order.created_at)}`}
        breadcrumbs={[
          { label: "Home", to: "/" },
          { label: "Orders", to: "/orders" },
          { label: order.order_number },
        ]}
        action={
          order.order_status === "pending_payment" ? (
            <Link
              ref={payBtnRef}
              to={`/orders/${order.order_number}/result?status=pending`}
              className="inline-flex min-h-11 items-center bg-atomic-tangerine-300 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-atomic-tangerine-400"
            >
              Complete payment
            </Link>
          ) : null
        }
      />

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        {state.actionError && (
          <div className="mb-6">
            <ErrorState message={state.actionError} />
          </div>
        )}

        <section
          className="mb-8 border border-ink/15 bg-surface-elevated p-5 sm:p-6"
          aria-labelledby="order-status-heading"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/12 pb-4">
            <h2
              id="order-status-heading"
              className="font-heading text-lg font-bold text-ink"
            >
              Order status
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={order.order_status} />
              <StatusBadge status={order.payment_status} />
            </div>
          </div>

          {order.order_status === "cancelled" ? (
            <div className="mt-5 flex items-start gap-3 border border-danger/35 bg-danger/5 p-4 text-sm text-danger">
              <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
              <p>This order was cancelled. Reserved stock has been restored.</p>
            </div>
          ) : (
            <ol
              className="mt-6 grid gap-3 sm:grid-cols-5 sm:gap-2"
              aria-label="Fulfillment progress"
            >
              {STEPS.map((step, index) => {
                const reached = index <= currentStep;
                const isCurrent = index === currentStep;
                return (
                  <li
                    key={step}
                    aria-current={isCurrent ? "step" : undefined}
                    className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2"
                  >
                    <div className="flex w-full items-center gap-2">
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center border text-xs font-bold ${
                          reached
                            ? "border-ink bg-ink text-white"
                            : "border-ink/20 bg-surface-elevated text-muted"
                        }`}
                      >
                        {reached ? (
                          <CheckIcon className="h-3.5 w-3.5" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`hidden h-0.5 flex-1 sm:block ${
                          index === STEPS.length - 1
                            ? "bg-transparent"
                            : index < currentStep
                              ? "bg-ink"
                              : "bg-ink/15"
                        }`}
                      />
                    </div>
                    <span
                      className={`font-accent text-[0.68rem] uppercase tracking-[0.12em] ${
                        reached ? "font-bold text-ink" : "text-muted"
                      }`}
                    >
                      {readableStatus(step)}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}

          {order.payment_status === "refund_required" && (
            <div className="mt-5 flex items-start gap-3 border border-danger/40 bg-atomic-tangerine-900 p-4 text-sm text-atomic-tangerine-200">
              <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
                A payment arrived after cancellation and is flagged for manual
                refund.
              </p>
            </div>
          )}

          {trackingUrl && (
            <div className="mt-5 flex flex-wrap items-center gap-3 border border-ink/15 bg-surface-muted p-4 text-sm">
              <TruckIcon className="h-5 w-5 shrink-0 text-ink" />
              <span className="text-muted">Shipment tracking:</span>
              <a
                href={trackingUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-primary hover:underline"
              >
                {order.courier_name ||
                  order.tracking_number ||
                  "Track shipment"}
              </a>
            </div>
          )}

          {order.is_cancellable && (
            <div className="mt-5 border-t border-ink/12 pt-4">
              <Button
                type="button"
                variant="dangerOutline"
                size="sm"
                disabled={state.cancelling}
                aria-busy={state.cancelling}
                onClick={handleCancel}
              >
                {state.cancelling ? "Cancelling..." : "Cancel order"}
              </Button>
            </div>
          )}
        </section>

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section
            className="border border-ink/15 bg-surface-elevated p-5 sm:p-6"
            aria-labelledby="order-items-heading"
          >
            <h2
              id="order-items-heading"
              className="font-heading border-b border-ink/12 pb-4 text-lg font-bold text-ink"
            >
              Items ({order.items.length})
            </h2>
            <ul className="divide-y divide-ink/10">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-4 py-4">
                  <ProductImage
                    src={item.image_url}
                    alt={item.name}
                    className="h-20 w-16 shrink-0 bg-surface-muted object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-body text-sm font-bold text-ink sm:text-base">
                      {item.name}
                    </p>
                    <p className="mt-1 font-accent text-[0.68rem] uppercase tracking-[0.12em] text-muted">
                      Size {item.size} · {item.color} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-ink tabular-nums">
                    {formatPrice(item.total)}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <aside className="space-y-6 border border-ink/20 border-t-4 border-t-ink bg-surface-elevated p-6 lg:sticky lg:top-24">
            <div>
              <h2 className="font-heading text-lg font-bold text-ink">
                Totals
              </h2>
              <div className="mt-4 space-y-2 text-sm text-ink tabular-nums">
                <div className="flex justify-between">
                  <span className="text-muted">Subtotal</span>
                  <span>{formatPrice(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Shipping</span>
                  <span>{formatPrice(order.shipping_charge)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Tax</span>
                  <span>{formatPrice(order.tax_amount)}</span>
                </div>
                <div className="flex items-baseline justify-between border-t border-ink/15 pt-3 text-base font-bold text-ink">
                  <span>Total</span>
                  <span className="text-lg">
                    {formatPrice(order.total_amount)}
                  </span>
                </div>
                <p className="pt-1 text-xs text-muted">
                  Payment method: {readableStatus(order.payment_method)}
                </p>
              </div>
            </div>

            <div className="border-t border-ink/12 pt-5">
              <h2 className="font-heading text-base font-bold text-ink">
                Delivery address
              </h2>
              <div className="mt-3 space-y-1 text-sm leading-relaxed text-muted">
                <p className="font-semibold text-ink">{order.address_name}</p>
                <p>{order.address_line}</p>
                <p>
                  {order.address_city}, {order.address_state}{" "}
                  {order.address_pincode}
                </p>
                <p>
                  {order.address_country} · {order.address_phone}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
