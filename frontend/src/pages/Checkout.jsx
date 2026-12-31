import Button from '../components/Button'

import { useEffect, useRef, useState } from "react";

import { Link, useNavigate } from "react-router-dom";

import { useDispatch, useSelector } from "react-redux";

import { api, extractError } from "../api/client";
import AddressForm from "../components/AddressForm";
import { MapPinIcon, ShieldIcon, TruckIcon } from "../components/Icons";
import Loading from "../components/Loading";
import PageHeader from "../components/PageHeader";
import ProductImage from "../components/ProductImage";
import { EmptyState, ErrorState } from "../components/StateViews";
import { useGsapButton } from "../hooks/useGsapButton";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchCart } from "../store/cartSlice";
import { formatPrice } from "../utils/format";
import { payWithRazorpay, paymentError } from "../utils/razorpay";

const blankAddress = {
  name: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
  is_default: false,
};

export default function Checkout() {
  usePageTitle("Checkout");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState(null);
  const [preview, setPreview] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("razorpay");
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState(blankAddress);
  const [addressRequestKey, setAddressRequestKey] = useState(0);
  const [state, setState] = useState({
    loading: true,
    error: null,
    previewLoading: false,
    submitting: false,
    savingAddress: false,
    actionError: null,
  });
  const idempotencyKey = useRef(
    crypto.randomUUID?.() || `idem-${Date.now()}-${Math.random()}`,
  );
  const payBtnRef = useGsapButton({ hoverScale: 1.015 });

  useEffect(() => {
    let active = true;
    api
      .get("/addresses/")
      .then((res) => {
        if (!active) return;
        setAddresses(res.data);
        setAddressId(res.data[0]?.id || null);
        if (res.data.length === 0) setShowAddressForm(true);
        setState((prev) => ({ ...prev, loading: false }));
      })
      .catch((error) => {
        if (active) setState({ loading: false, error: extractError(error) });
      });
    return () => {
      active = false;
    };
  }, [addressRequestKey]);

  useEffect(() => {
    if (!addressId) {
      setPreview(null);
      setState((prev) => ({
        ...prev,
        previewLoading: false,
        actionError: null,
      }));
      return;
    }
    let active = true;
    setState((prev) => ({ ...prev, previewLoading: true, actionError: null }));
    api
      .post("/checkout/preview/", { address_id: addressId })
      .then((response) => {
        if (!active) return;
        setPreview(response.data);
        setState((prev) => ({
          ...prev,
          previewLoading: false,
          actionError: null,
        }));
      })
      .catch((error) => {
        if (!active) return;
        setState((prev) => ({
          ...prev,
          previewLoading: false,
          actionError: extractError(error),
        }));
      });
    return () => {
      active = false;
    };
  }, [addressId]);

  const saveAddress = async (event) => {
    event.preventDefault();
    setState((prev) => ({ ...prev, savingAddress: true, actionError: null }));
    try {
      const { data } = await api.post("/addresses/", addressForm);
      setAddresses((prev) => [
        data,
        ...prev.map((a) =>
          addressForm.is_default ? { ...a, is_default: false } : a,
        ),
      ]);
      setAddressId(data.id);
      setShowAddressForm(false);
      setAddressForm(blankAddress);
    } catch (error) {
      setState((prev) => ({ ...prev, actionError: extractError(error) }));
    } finally {
      setState((prev) => ({ ...prev, savingAddress: false }));
    }
  };

  const handlePay = async () => {
    if (!addressId || !preview || state.submitting) return;
    setState((prev) => ({ ...prev, submitting: true, actionError: null }));
    try {
      const { data: order } = await api.post("/orders/", {
        address_id: addressId,
        payment_method: paymentMethod,
        idempotency_key: idempotencyKey.current,
      });
      if (paymentMethod === "cod") {
        await dispatch(fetchCart());
        navigate(`/orders/${order.order_number}/result?status=success`, {
          replace: true,
        });
        return;
      }
      try {
        await payWithRazorpay(order.order_number, {
          name: user?.full_name,
          email: user?.email,
          contact: user?.phone,
        });
        idempotencyKey.current =
          crypto.randomUUID?.() || `idem-${Date.now()}-${Math.random()}`;
        await dispatch(fetchCart());
        navigate(`/orders/${order.order_number}/result?status=success`, {
          replace: true,
        });
      } catch (paymentErrorObj) {
        const message = paymentError(paymentErrorObj);
        const pending = /closed before completion|pending/i.test(message);
        navigate(
          `/orders/${order.order_number}/result?status=${pending ? "pending" : "failed"}&reason=${encodeURIComponent(message)}`,
          { replace: true },
        );
      }
    } catch (error) {
      setState((prev) => ({ ...prev, actionError: extractError(error) }));
    } finally {
      setState((prev) => ({ ...prev, submitting: false }));
    }
  };

  if (state.loading) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Loading variant="list" label="Preparing checkout..." />
      </div>
    );
  }
  if (state.error) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <ErrorState
          message={state.error}
          onRetry={() => {
            setState((prev) => ({ ...prev, loading: true, error: null }));
            setAddressRequestKey((value) => value + 1);
          }}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        tone="azure"
        title="Checkout"
        subtitle="Confirm your delivery address and payment method."
        breadcrumbs={[
          { label: "Home", to: "/" },
          { label: "Cart", to: "/cart" },
          { label: "Checkout" },
        ]}
      />

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        {state.actionError && (
          <div className="mb-6">
            <ErrorState message={state.actionError} />
          </div>
        )}

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-8">
            <section
              aria-labelledby="delivery-heading"
              className="border border-ink/15 bg-surface-elevated p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/12 pb-4">
                <div className="flex items-center gap-2.5">
                  <MapPinIcon className="h-5 w-5 text-ink" />
                  <h2
                    id="delivery-heading"
                    className="font-heading text-lg font-bold text-ink"
                  >
                    Delivery address
                  </h2>
                </div>
                <Button
                  type="button"
                  onClick={() => setShowAddressForm((value) => !value)}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  {showAddressForm ? "Cancel" : "Add new address"}
                </Button>
              </div>

              {addresses.length > 0 && (
                <div className="mt-5 space-y-3">
                  {addresses.map((address) => {
                    const selected = addressId === address.id;
                    return (
                      <label
                        key={address.id}
                        className={`block cursor-pointer border p-4 text-sm transition-colors ${
                          selected
                            ? "border-ink bg-ink/[0.03]"
                            : "border-ink/15 hover:border-ink/40"
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2.5">
                          <input
                            type="radio"
                            name="address"
                            checked={selected}
                            onChange={() => setAddressId(address.id)}
                            className="h-4 w-4"
                          />
                          <span className="font-bold text-ink">
                            {address.name}
                          </span>
                          {address.is_default && (
                            <span className="border border-ink/25 bg-surface-muted px-2 py-0.5 font-accent text-[0.62rem] uppercase tracking-[0.12em] text-ink">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 pl-6.5 text-muted">
                          {address.address}, {address.city}, {address.state}{" "}
                          {address.pincode}, {address.country}
                        </p>
                        <p className="mt-0.5 pl-6.5 text-muted">
                          {address.phone}
                        </p>
                      </label>
                    );
                  })}
                </div>
              )}

              {showAddressForm && (
                <div className="mt-5">
                  <AddressForm
                    title="New delivery address"
                    idPrefix="checkout-address"
                    value={addressForm}
                    onChange={setAddressForm}
                    onSubmit={saveAddress}
                    onCancel={
                      addresses.length > 0
                        ? () => setShowAddressForm(false)
                        : undefined
                    }
                    submitting={state.savingAddress || state.submitting}
                    submitLabel="Save address"
                  />
                </div>
              )}

              {addresses.length === 0 && !showAddressForm && (
                <div className="mt-5">
                  <EmptyState
                    title="Add a delivery address"
                    description="You need a delivery address before placing an order."
                  />
                </div>
              )}
            </section>

            <section
              aria-labelledby="payment-heading"
              className="border border-ink/15 bg-surface-elevated p-5 sm:p-6"
            >
              <div className="flex items-center gap-2.5 border-b border-ink/12 pb-4">
                <ShieldIcon className="h-5 w-5 text-ink" />
                <h2
                  id="payment-heading"
                  className="font-heading text-lg font-bold text-ink"
                >
                  Payment method
                </h2>
              </div>

              <div className="mt-5 space-y-3">
                <label
                  className={`block cursor-pointer border p-4 text-sm transition-colors ${
                    paymentMethod === "razorpay"
                      ? "border-ink bg-ink/[0.03]"
                      : "border-ink/15 hover:border-ink/40"
                  }`}
                >
                  <div className="flex items-center gap-2.5 font-bold text-ink">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === "razorpay"}
                      onChange={() => setPaymentMethod("razorpay")}
                      className="h-4 w-4"
                    />
                    <span>Pay online (Razorpay)</span>
                  </div>
                  <p className="mt-1 pl-6.5 text-xs leading-relaxed text-muted">
                    UPI, cards, and net banking. Stock is reserved for 15
                    minutes during payment.
                  </p>
                </label>

                <label
                  className={`block cursor-pointer border p-4 text-sm transition-colors ${
                    paymentMethod === "cod"
                      ? "border-ink bg-ink/[0.03]"
                      : "border-ink/15 hover:border-ink/40"
                  }`}
                >
                  <div className="flex items-center gap-2.5 font-bold text-ink">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === "cod"}
                      onChange={() => setPaymentMethod("cod")}
                      className="h-4 w-4"
                    />
                    <span className="inline-flex items-center gap-2">
                      <TruckIcon className="h-4 w-4 text-muted" />
                      Cash on Delivery
                    </span>
                  </div>
                  <p className="mt-1 pl-6.5 text-xs leading-relaxed text-muted">
                    Pay when your order arrives at the delivery address.
                  </p>
                </label>
              </div>
            </section>
          </div>

          <aside className="border border-ink/20 border-t-4 border-t-ink bg-surface-elevated p-6 lg:sticky lg:top-24">
            <h2 className="font-heading text-lg font-bold text-ink">
              Order summary
            </h2>

            {state.previewLoading ? (
              <Loading label="Updating order total..." />
            ) : !preview ? (
              <p className="mt-4 text-sm leading-relaxed text-muted">
                Select a delivery address to view the final order total.
              </p>
            ) : (
              <>
                <div className="mt-4 divide-y divide-ink/10 border-y border-ink/12">
                  {preview.items.map((item) => (
                    <div
                      key={`${item.variant_id}`}
                      className="flex items-center gap-3 py-3"
                    >
                      <ProductImage
                        src={item.image_url}
                        alt={item.name}
                        className="h-16 w-14 shrink-0 bg-surface-muted object-cover"
                      />
                      <span className="min-w-0 flex-1 text-sm font-medium text-ink">
                        {item.name}
                        <span className="mt-0.5 block text-xs font-normal text-muted">
                          {item.size} / {item.color} · Qty {item.quantity}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold text-ink tabular-nums">
                        {formatPrice(item.total)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 space-y-2 text-sm text-ink tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-muted">Subtotal</span>
                    <span>{formatPrice(preview.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Shipping</span>
                    <span>{formatPrice(preview.shipping_charge)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Tax</span>
                    <span>{formatPrice(preview.tax_amount)}</span>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between border-t border-ink/15 pt-4 text-base font-bold text-ink tabular-nums">
                  <span>Total payable</span>
                  <span className="text-lg">
                    {formatPrice(preview.total_amount)}
                  </span>
                </div>
              </>
            )}

            <Button
              ref={payBtnRef}
              type="button"
              variant="primary"
              size="lg"
              disabled={state.submitting || state.previewLoading || !preview}
              onClick={handlePay}
              aria-busy={state.submitting}
              className="mt-6 w-full"
            >
              {state.submitting
                ? "Processing..."
                : paymentMethod === "cod"
                  ? "Place COD order"
                  : `Pay ${preview ? formatPrice(preview.total_amount) : ""}`}
            </Button>

            <p className="mt-3 text-center text-xs leading-relaxed text-muted">
              Totals are calculated by the server. Payment is verified before
              confirmation.
            </p>
            <div className="mt-4 border-t border-ink/10 pt-3 text-center">
              <Link
                to="/cart"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Back to cart
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
