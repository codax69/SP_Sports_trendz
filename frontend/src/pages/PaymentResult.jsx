import Button from '../components/Button'

import { useCallback, useEffect, useState } from "react";

import { Link, useParams, useSearchParams } from "react-router-dom";

import { useDispatch, useSelector } from "react-redux";

import { api, extractError } from "../api/client";
import { AlertIcon, CheckIcon, ClockIcon } from "../components/Icons";
import Loading from "../components/Loading";
import { ErrorState } from "../components/StateViews";
import StatusBadge from "../components/StatusBadge";
import { useGsapButton } from "../hooks/useGsapButton";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchCart } from "../store/cartSlice";
import { formatPrice } from "../utils/format";
import { payWithRazorpay, paymentError } from "../utils/razorpay";

export default function PaymentResult() {
  usePageTitle("Payment result");
  const { orderNumber } = useParams();
  const [params] = useSearchParams();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [order, setOrder] = useState(null);
  const [state, setState] = useState({
    loading: true,
    error: null,
    retrying: false,
    retryError: null,
  });
  const retryBtnRef = useGsapButton({ hoverScale: 1.015 });

  const loadOrder = useCallback(async () => {
    try {
      const { data } = await api.get(`/orders/${orderNumber}/`);
      setOrder(data);
      setState((prev) => ({ ...prev, loading: false, error: null }));
      return data;
    } catch (error) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: extractError(error),
      }));
      return null;
    }
  }, [orderNumber]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const initialStatus = params.get("status");
  const needsPolling =
    order &&
    order.order_status === "pending_payment" &&
    initialStatus !== "failed";

  useEffect(() => {
    if (!needsPolling) return undefined;
    let attempts = 0;
    const timer = setInterval(async () => {
      attempts += 1;
      const data = await loadOrder();
      if (data?.order_status !== "pending_payment" || attempts >= 6) {
        clearInterval(timer);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [needsPolling, loadOrder]);

  const handleRetry = async () => {
    setState((prev) => ({ ...prev, retrying: true, retryError: null }));
    try {
      await payWithRazorpay(orderNumber, {
        name: user?.full_name,
        email: user?.email,
        contact: user?.phone,
      });
      await dispatch(fetchCart());
      await loadOrder();
    } catch (error) {
      setState((prev) => ({ ...prev, retryError: paymentError(error) }));
    } finally {
      setState((prev) => ({ ...prev, retrying: false }));
    }
  };

  if (state.loading) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Loading label="Checking payment status..." />
      </div>
    );
  }
  if (state.error) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <ErrorState message={state.error} onRetry={loadOrder} />
      </div>
    );
  }
  if (!order) return null;

  const confirmed =
    order.order_status !== "pending_payment" &&
    order.order_status !== "cancelled";
  const pending = order.order_status === "pending_payment";
  const canRetry = pending && order.payment_method === "razorpay";

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto max-w-xl border-2 border-ink border-t-4 border-t-atomic-tangerine-300 bg-surface-elevated p-6 text-center sm:p-10">
        <div
          role="status"
          aria-live="polite"
          className={`mx-auto flex h-14 w-14 items-center justify-center border ${
            confirmed
              ? "border-primary/40 bg-baltic-blue-900/50 text-primary"
              : pending
                ? "border-peach-glow-200/50 bg-peach-glow-900 text-peach-glow-100"
                : "border-danger/40 bg-danger/5 text-danger"
          }`}
        >
          {confirmed ? (
            <CheckIcon className="h-7 w-7" />
          ) : pending ? (
            <ClockIcon className="h-7 w-7" />
          ) : (
            <AlertIcon className="h-7 w-7" />
          )}
        </div>

        <h1 className="font-heading mt-6 text-2xl font-bold text-ink sm:text-3xl">
          {confirmed
            ? "Payment confirmed"
            : pending
              ? "Payment pending"
              : "Payment failed"}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
          {confirmed
            ? `Order ${order.order_number} is confirmed. A confirmation email has been sent.`
            : pending
              ? "We are still confirming your payment with the gateway. This page updates automatically."
              : params.get("reason") ||
                "You can retry the payment or place a new order."}
        </p>

        <dl className="mt-7 grid grid-cols-2 gap-4 border border-ink/12 bg-surface-muted p-5 text-left text-sm">
          <div>
            <dt className="font-accent text-[0.65rem] uppercase tracking-[0.14em] text-muted">
              Order
            </dt>
            <dd className="mt-1 font-bold text-ink tabular-nums">
              {order.order_number}
            </dd>
          </div>
          <div>
            <dt className="font-accent text-[0.65rem] uppercase tracking-[0.14em] text-muted">
              Total
            </dt>
            <dd className="mt-1 font-bold text-ink tabular-nums">
              {formatPrice(order.total_amount)}
            </dd>
          </div>
          <div>
            <dt className="font-accent text-[0.65rem] uppercase tracking-[0.14em] text-muted">
              Order status
            </dt>
            <dd className="mt-1.5">
              <StatusBadge status={order.order_status} />
            </dd>
          </div>
          <div>
            <dt className="font-accent text-[0.65rem] uppercase tracking-[0.14em] text-muted">
              Payment status
            </dt>
            <dd className="mt-1.5">
              <StatusBadge status={order.payment_status} />
            </dd>
          </div>
        </dl>

        {state.retryError && (
          <div className="mt-5 text-left">
            <ErrorState message={state.retryError} />
          </div>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {canRetry && (
            <Button
              ref={retryBtnRef}
              type="button"
              variant="primary"
              size="md"
              disabled={state.retrying}
              aria-busy={state.retrying}
              onClick={handleRetry}
            >
              {state.retrying ? "Retrying..." : "Retry payment"}
            </Button>
          )}
          <Link
            to={`/orders/${order.order_number}`}
            className="inline-flex min-h-11 items-center justify-center border border-ink/25 bg-surface-elevated px-6 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-surface-muted"
          >
            View order
          </Link>
          <Link
            to="/products"
            className="inline-flex min-h-11 items-center justify-center px-4 py-2.5 text-sm font-semibold text-primary hover:underline"
          >
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
