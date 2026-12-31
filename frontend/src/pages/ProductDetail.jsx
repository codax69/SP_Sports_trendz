import Button from '../components/Button'

import { useEffect, useMemo, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import { useDispatch, useSelector } from "react-redux";

import { api, extractError } from "../api/client";
import { ShieldIcon, TruckIcon } from "../components/Icons";
import Loading from "../components/Loading";
import PageHeader from "../components/PageHeader";
import ProductImage from "../components/ProductImage";
import ShoppingBagIcon from "../components/ShoppingBagIcon";
import { ErrorState } from "../components/StateViews";
import { useGsapButton } from "../hooks/useGsapButton";
import { usePageTitle } from "../hooks/usePageTitle";
import { addToCart } from "../store/cartSlice";
import { formatPrice } from "../utils/format";

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [product, setProduct] = useState(null);
  const [loadedSlug, setLoadedSlug] = useState("");
  const [requestKey, setRequestKey] = useState(0);
  const [state, setState] = useState({
    loading: true,
    error: null,
    actionError: null,
    adding: false,
  });
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [mainImage, setMainImage] = useState("");
  const addRef = useGsapButton({ hoverScale: 1.015 });

  usePageTitle(product?.name || "Product");

  useEffect(() => {
    let active = true;
    api
      .get(`/products/${slug}/`)
      .then((response) => {
        if (!active) return;
        const nextProduct = response.data;
        const firstAvailable =
          nextProduct.variants.find((variant) => variant.stock_quantity > 0) ||
          nextProduct.variants[0];
        setProduct(nextProduct);
        setSize(firstAvailable?.size || "");
        setColor(firstAvailable?.color || "");
        setMainImage(
          nextProduct.images[0]?.image_url || nextProduct.image || "",
        );
        setQuantity(1);
        setLoadedSlug(slug);
        setState({
          loading: false,
          error: null,
          actionError: null,
          adding: false,
        });
      })
      .catch((error) => {
        if (!active) return;
        setLoadedSlug(slug);
        setState({
          loading: false,
          error: extractError(error),
          actionError: null,
          adding: false,
        });
      });
    return () => {
      active = false;
    };
  }, [slug, requestKey]);

  const sizes = useMemo(
    () => [...new Set(product?.variants.map((variant) => variant.size) || [])],
    [product],
  );
  const colors = useMemo(
    () => [...new Set(product?.variants.map((variant) => variant.color) || [])],
    [product],
  );
  const selectedVariant = product?.variants.find(
    (variant) => variant.size === size && variant.color === color,
  );
  const images = product?.images?.length
    ? product.images
    : [{ id: "primary", image_url: product?.image || "" }];

  const chooseSize = (option) => {
    setSize(option);
    const matchingColor =
      product.variants.find(
        (variant) =>
          variant.size === option &&
          variant.color === color &&
          variant.stock_quantity > 0,
      ) ||
      product.variants.find(
        (variant) => variant.size === option && variant.stock_quantity > 0,
      );
    if (matchingColor) setColor(matchingColor.color);
  };

  const chooseColor = (option) => {
    setColor(option);
    const matchingSize =
      product.variants.find(
        (variant) =>
          variant.color === option &&
          variant.size === size &&
          variant.stock_quantity > 0,
      ) ||
      product.variants.find(
        (variant) => variant.color === option && variant.stock_quantity > 0,
      );
    if (matchingSize) setSize(matchingSize.size);
  };

  const handleAdd = async () => {
    if (!selectedVariant || selectedVariant.stock_quantity < 1) return;
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(`/products/${slug}`)}`);
      return;
    }
    setState((previous) => ({ ...previous, adding: true, actionError: null }));
    const result = await dispatch(
      addToCart({ variant_id: selectedVariant.id, quantity }),
    );
    setState((previous) => ({ ...previous, adding: false }));
    if (addToCart.fulfilled.match(result)) {
      navigate("/cart");
    } else {
      setState((previous) => ({
        ...previous,
        actionError: extractError(result.payload),
      }));
    }
  };

  if (state.loading || loadedSlug !== slug) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Loading variant="detail" label="Loading product..." />
      </div>
    );
  }
  if (state.error) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <ErrorState
          message={state.error}
          onRetry={() => {
            setState({
              loading: true,
              error: null,
              actionError: null,
              adding: false,
            });
            setRequestKey((value) => value + 1);
          }}
        />
      </div>
    );
  }
  if (!product) return null;

  const activePrice = Number(selectedVariant?.price ?? product.price);
  const basePrice = Number(product.base_price);
  const hasDiscount =
    Boolean(product.discount_price) && basePrice > activePrice;
  const discountPct = hasDiscount
    ? Math.round(((basePrice - activePrice) / basePrice) * 100)
    : 0;
  const maxQty = selectedVariant?.stock_quantity || 1;

  return (
    <div>
      <PageHeader
        tone="beige"
        compact
        title={product.category?.name || "Product details"}
        breadcrumbs={[
          { label: "Home", to: "/" },
          { label: "Shop", to: "/products" },
          { label: product.name },
        ]}
      />

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12">
          <section
            aria-label={`${product.name} images`}
            className="flex flex-col-reverse gap-3 lg:flex-row"
          >
            {images.length > 1 && (
              <div
                className="flex gap-2.5 overflow-x-auto pb-1 lg:w-20 lg:shrink-0 lg:flex-col lg:overflow-visible"
                aria-label="Choose product image"
              >
                {images.map((image, index) => (
                  <Button
                    key={image.id}
                    type="button"
                    onClick={() => setMainImage(image.image_url)}
                    className={`h-20 w-16 shrink-0 overflow-hidden border-2 bg-surface-muted transition-colors lg:h-24 lg:w-full ${
                      mainImage === image.image_url
                        ? "border-ink"
                        : "border-transparent hover:border-ink/30"
                    }`}
                    aria-label={`View product image ${index + 1}`}
                    aria-pressed={mainImage === image.image_url}
                  >
                    <ProductImage
                      src={image.image_url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </Button>
                ))}
              </div>
            )}

            <div className="aspect-[4/5] flex-1 overflow-hidden bg-surface-muted">
              <ProductImage
                src={mainImage || images[0]?.image_url}
                alt={product.name}
                loading="eager"
                className="h-full w-full object-cover"
              />
            </div>
          </section>

          <section
            className="space-y-6 border border-ink/15 border-t-4 border-t-ink bg-surface-elevated p-5 sm:p-7 lg:sticky lg:top-24"
            aria-labelledby="product-name"
          >
            <div className="border-b border-ink/12 pb-5">
              {product.is_featured && (
                <span className="mb-2 inline-block bg-ink px-2 py-1 font-accent text-[0.62rem] uppercase leading-none tracking-[0.14em] text-white">
                  Featured
                </span>
              )}
              <h2
                id="product-name"
                className="font-body text-2xl font-bold leading-tight text-ink sm:text-3xl"
              >
                {product.name}
              </h2>
              <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums">
                <p className="text-2xl font-bold text-ink">
                  {formatPrice(activePrice)}
                </p>
                {hasDiscount && (
                  <>
                    <p className="text-base text-muted line-through">
                      {formatPrice(basePrice)}
                    </p>
                    <span className="bg-atomic-tangerine-300 px-2 py-0.5 font-accent text-[0.65rem] uppercase leading-none tracking-[0.12em] text-white">
                      {discountPct}% off
                    </span>
                  </>
                )}
              </div>
            </div>

            <p className="max-w-prose text-base leading-relaxed text-muted">
              {product.description ||
                "Details for this product are not available."}
            </p>

            <fieldset>
              <legend className="font-accent text-xs uppercase tracking-[0.16em] text-ink">
                Size{" "}
                <span className="ml-1 font-body text-sm normal-case tracking-normal text-muted">
                  {size}
                </span>
              </legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {sizes.map((option) => {
                  const available = product.variants.some(
                    (variant) =>
                      variant.size === option && variant.stock_quantity > 0,
                  );
                  const selected = size === option;
                  return (
                    <Button
                      key={option}
                      type="button"
                      disabled={!available}
                      onClick={() => chooseSize(option)}
                      className={`min-h-11 min-w-12 border px-3.5 py-2 text-sm font-semibold transition-colors ${
                        selected
                          ? "border-ink bg-ink text-white"
                          : "border-ink/25 bg-surface-elevated text-ink hover:border-ink"
                      } disabled:cursor-not-allowed disabled:opacity-35 disabled:line-through`}
                      aria-pressed={selected}
                    >
                      {option}
                    </Button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend className="font-accent text-xs uppercase tracking-[0.16em] text-ink">
                Color{" "}
                <span className="ml-1 font-body text-sm normal-case tracking-normal text-muted">
                  {color}
                </span>
              </legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {colors.map((option) => {
                  const available = product.variants.some(
                    (variant) =>
                      variant.color === option && variant.stock_quantity > 0,
                  );
                  const selected = color === option;
                  return (
                    <Button
                      key={option}
                      type="button"
                      disabled={!available}
                      onClick={() => chooseColor(option)}
                      className={`min-h-11 border px-4 py-2 text-sm font-semibold transition-colors ${
                        selected
                          ? "border-ink bg-ink text-white"
                          : "border-ink/25 bg-surface-elevated text-ink hover:border-ink"
                      } disabled:cursor-not-allowed disabled:opacity-35 disabled:line-through`}
                      aria-pressed={selected}
                    >
                      {option}
                    </Button>
                  );
                })}
              </div>
            </fieldset>

            <p className="text-sm" aria-live="polite">
              {selectedVariant?.stock_quantity > 0 ? (
                <span className="font-semibold text-success">
                  In stock · {selectedVariant.stock_quantity} available
                </span>
              ) : selectedVariant ? (
                <span className="font-semibold text-danger">
                  Out of stock for this combination
                </span>
              ) : (
                <span className="font-medium text-muted">
                  Choose a size and color
                </span>
              )}
            </p>

            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label
                  htmlFor="quantity"
                  className="block font-accent text-xs uppercase tracking-[0.16em] text-ink"
                >
                  Quantity
                </label>
                <div className="mt-1.5 inline-flex min-h-12 items-center border border-ink/25 bg-surface-elevated">
                  <Button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={
                      !selectedVariant ||
                      selectedVariant.stock_quantity < 1 ||
                      quantity <= 1
                    }
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="min-h-12 min-w-11 text-base font-bold text-ink transition-colors hover:bg-surface-muted disabled:opacity-35"
                  >
                    −
                  </Button>
                  <input
                    id="quantity"
                    name="quantity"
                    type="number"
                    min="1"
                    max={maxQty}
                    value={quantity}
                    onChange={(event) =>
                      setQuantity(
                        Math.min(
                          maxQty,
                          Math.max(1, Number(event.target.value) || 1),
                        ),
                      )
                    }
                    disabled={
                      !selectedVariant || selectedVariant.stock_quantity < 1
                    }
                    className="min-h-12 w-12 border-x border-ink/15 bg-transparent text-center text-sm font-bold text-ink tabular-nums disabled:opacity-50"
                  />
                  <Button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={
                      !selectedVariant ||
                      selectedVariant.stock_quantity < 1 ||
                      quantity >= maxQty
                    }
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    className="min-h-12 min-w-11 text-base font-bold text-ink transition-colors hover:bg-surface-muted disabled:opacity-35"
                  >
                    +
                  </Button>
                </div>
              </div>

              <Button
                ref={addRef}
                type="button"
                variant="primary"
                size="lg"
                onClick={handleAdd}
                disabled={
                  !selectedVariant ||
                  selectedVariant.stock_quantity < 1 ||
                  state.adding
                }
                aria-busy={state.adding}
                className="flex-1 sm:min-w-52"
              >
                <ShoppingBagIcon className="h-5 w-5 shrink-0" />
                <span>
                  {state.adding ? "Adding to cart..." : "Add to cart"}
                </span>
              </Button>
            </div>

            {state.actionError && <ErrorState message={state.actionError} />}

            <div className="space-y-3 border-t border-ink/15 pt-5 text-sm text-muted">
              <div className="flex items-start gap-3">
                <TruckIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink" />
                <p>
                  Shipping charges and delivery estimates are shown before
                  checkout payment.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <ShieldIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink" />
                <p>
                  Online payments processed through Razorpay. Cash on Delivery
                  available on eligible pincodes.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
