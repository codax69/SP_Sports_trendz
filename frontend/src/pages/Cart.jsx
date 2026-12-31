import Button from '../components/Button'

import { useEffect } from "react";

import { Link } from "react-router-dom";

import { useDispatch, useSelector } from "react-redux";

import { extractError } from "../api/client";
import { TrashIcon } from "../components/Icons";
import Loading from "../components/Loading";
import PageHeader from "../components/PageHeader";
import ProductImage from "../components/ProductImage";
import ShoppingBagIcon from "../components/ShoppingBagIcon";
import { EmptyState, ErrorState } from "../components/StateViews";
import { useGsapButton } from "../hooks/useGsapButton";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchCart, removeCartItem, updateCartItem } from "../store/cartSlice";
import { formatPrice } from "../utils/format";

export default function Cart() {
  usePageTitle("Cart");
  const dispatch = useDispatch();
  const { data, loading, error } = useSelector((state) => state.cart);
  const checkoutRef = useGsapButton({ hoverScale: 1.015 });

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  const handleQuantity = async (item, next) => {
    if (next < 1 || next > item.stock_quantity) return;
    await dispatch(updateCartItem({ id: item.id, quantity: next }));
  };

  return (
    <div>
      <PageHeader
        tone="ink"
        title="Your cart"
        subtitle={
          data.item_count > 0
            ? `${data.item_count} ${data.item_count === 1 ? "item" : "items"} ready for checkout.`
            : "Review items before checkout."
        }
        breadcrumbs={[{ label: "Home", to: "/" }, { label: "Cart" }]}
        action={
          data.items.length > 0 ? (
            <Link
              to="/products"
              className="font-accent text-xs uppercase tracking-[0.14em] text-white/85 hover:text-atomic-tangerine focus-visible:outline-white"
            >
              Continue shopping →
            </Link>
          ) : null
        }
      />

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        {loading && <Loading variant="list" label="Loading cart..." />}
        {error && (
          <ErrorState
            message={extractError(error)}
            onRetry={() => dispatch(fetchCart())}
          />
        )}
        {!loading &&
          !error &&
          (data.items.length === 0 ? (
            <EmptyState
              icon={<ShoppingBagIcon className="h-5 w-5" />}
              title="Your cart is empty"
              description="Browse activewear and sportswear to add items to your cart."
              action={
                <Link
                  to="/products"
                  className="inline-flex min-h-11 items-center bg-atomic-tangerine-300 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-atomic-tangerine-200"
                >
                  Start shopping
                </Link>
              }
            />
          ) : (
            <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
              <ul className="divide-y divide-ink/12 border-y border-ink/15 bg-surface-elevated">
                {data.items.map((item) => (
                  <li key={item.id} className="flex gap-4 p-4 sm:gap-5 sm:p-5">
                    <Link
                      to={`/products/${item.product_slug}`}
                      className="aspect-[4/5] w-20 shrink-0 overflow-hidden bg-surface-muted sm:w-24"
                    >
                      <ProductImage
                        src={item.image}
                        alt={item.product_name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            to={`/products/${item.product_slug}`}
                            className="font-body text-base font-bold leading-snug text-ink transition-colors hover:text-primary"
                          >
                            {item.product_name}
                          </Link>
                          <p className="mt-1 font-accent text-[0.7rem] uppercase tracking-[0.12em] text-muted">
                            Size {item.size} · {item.color}
                          </p>
                          <p className="mt-1 text-sm text-muted tabular-nums">
                            {formatPrice(item.unit_price)} each
                          </p>
                        </div>
                        <span className="shrink-0 text-base font-bold text-ink tabular-nums">
                          {formatPrice(item.line_total)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex items-center border border-ink/25 bg-surface-elevated">
                          <Button
                            type="button"
                            aria-label={`Decrease ${item.product_name} quantity`}
                            disabled={item.quantity <= 1 || loading}
                            onClick={() =>
                              handleQuantity(item, item.quantity - 1)
                            }
                            className="min-h-10 min-w-10 text-sm font-bold text-ink transition-colors hover:bg-surface-muted disabled:opacity-35"
                          >
                            −
                          </Button>
                          <span className="min-w-10 px-2 text-center text-sm font-bold text-ink tabular-nums">
                            {item.quantity}
                          </span>
                          <Button
                            type="button"
                            aria-label={`Increase ${item.product_name} quantity`}
                            disabled={
                              item.quantity >= item.stock_quantity || loading
                            }
                            onClick={() =>
                              handleQuantity(item, item.quantity + 1)
                            }
                            className="min-h-10 min-w-10 text-sm font-bold text-ink transition-colors hover:bg-surface-muted disabled:opacity-35"
                          >
                            +
                          </Button>
                        </div>

                        <Button
                          type="button"
                          variant="dangerText"
                          onClick={() => dispatch(removeCartItem(item.id))}
                          className="min-h-9 gap-1.5 text-xs uppercase tracking-[0.1em]"
                        >
                          <TrashIcon className="h-4 w-4" />
                          <span>Remove</span>
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <aside className="border border-ink/20 border-t-4 border-t-ink bg-surface-elevated p-6 lg:sticky lg:top-24">
                <h2 className="font-heading text-lg font-bold text-ink">
                  Order summary
                </h2>
                <div className="mt-5 space-y-2.5 text-sm text-ink tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-muted">
                      Items ({data.item_count})
                    </span>
                    <span className="font-semibold">
                      {formatPrice(data.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Shipping</span>
                    <span className="text-xs text-muted">
                      Calculated at checkout
                    </span>
                  </div>
                </div>
                <div className="mt-4 flex items-baseline justify-between border-t border-ink/15 pt-4 text-base font-bold text-ink tabular-nums">
                  <span>Subtotal</span>
                  <span className="text-lg">{formatPrice(data.subtotal)}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  Shipping charges and taxes are confirmed by the server at
                  checkout.
                </p>
                <Link
                  ref={checkoutRef}
                  to="/checkout"
                  className="mt-6 flex min-h-12 w-full items-center justify-center bg-atomic-tangerine-300 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-atomic-tangerine-200 focus-visible:outline-primary motion-reduce:transition-none"
                >
                  Proceed to checkout
                </Link>
              </aside>
            </div>
          ))}
      </div>
    </div>
  );
}
