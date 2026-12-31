import Button from '../components/Button'

import { useEffect, useMemo, useRef, useState } from "react";

import { useSearchParams } from "react-router-dom";

import { api, extractError } from "../api/client";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  FilterIcon,
} from "../components/Icons";
import Loading from "../components/Loading";
import PageHeader from "../components/PageHeader";
import ProductCard from "../components/ProductCard";
import { EmptyState, ErrorState } from "../components/StateViews";
import { useBatchReveal } from "../hooks/useBatchReveal";
import { useGsapButton } from "../hooks/useGsapButton";
import { usePageTitle } from "../hooks/usePageTitle";

const EMPTY_FILTERS = {
  search: "",
  category: "",
  size: "",
  color: "",
  min_price: "",
  max_price: "",
  sort: "newest",
  featured: false,
};
const PRICE_RANGE_MAX = 5000;
const SIZE_FILTER_OPTIONS = ["S", "M", "L", "XL", "XXL"];
const COLOR_FILTER_OPTIONS = ["Blue", "White", "Red", "Orange"];

function clampPrice(value, fallback) {
  if (value === "" || value == null) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed)
    ? Math.min(PRICE_RANGE_MAX, Math.max(0, parsed))
    : fallback;
}

function formatRupees(value) {
  return Number(value).toLocaleString("en-IN");
}

const SORT_LABELS = {
  newest: "Newest",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
  name: "Name",
};

const INPUT_CLASS =
  "mt-1.5 min-h-10 w-full border border-ink/25 bg-surface-elevated px-3 py-2 text-sm font-normal text-ink placeholder:text-muted/60 transition-colors focus:border-primary focus-visible:outline-primary";

function filtersFromParams(params) {
  return {
    search: params.get("search") || "",
    category: params.get("category") || "",
    size: params.get("size") || "",
    color: params.get("color") || "",
    min_price: params.get("min_price") || "",
    max_price: params.get("max_price") || "",
    sort: params.get("sort") || "newest",
    featured: params.get("featured") === "true",
  };
}

export default function Products() {
  usePageTitle("Shop");
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [availableOptions, setAvailableOptions] = useState(null);
  const [categoriesError, setCategoriesError] = useState(null);
  const [categoriesRequestKey, setCategoriesRequestKey] = useState(0);
  const [result, setResult] = useState({
    results: [],
    count: 0,
    next: null,
    previous: null,
  });
  const [loadedKey, setLoadedKey] = useState("");
  const [requestKey, setRequestKey] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterDraft, setFilterDraft] = useState(() => ({
    key: params.toString(),
    values: filtersFromParams(params),
  }));
  const filters =
    filterDraft.key === params.toString()
      ? filterDraft.values
      : filtersFromParams(params);
  const rawMinPrice = clampPrice(filters.min_price, 0);
  const rawMaxPrice = clampPrice(filters.max_price, PRICE_RANGE_MAX);
  const selectedMinPrice = Math.min(rawMinPrice, rawMaxPrice);
  const selectedMaxPrice = Math.max(rawMinPrice, rawMaxPrice);
  const sliderTrackRef = useRef(null);
  const draggingPriceHandleRef = useRef(null);
  const priceThumbRefs = useRef({ min: null, max: null });
  const [state, setState] = useState({ loading: true, error: null });
  const applyBtnRef = useGsapButton({ hoverScale: 1.015 });
  const page = Number(params.get("page") || 1);

  useEffect(() => {
    let active = true;
    api
      .get("/categories/")
      .then((response) => {
        if (!active) return;
        setCategories(response.data);
        setCategoriesError(null);
      })
      .catch((error) => {
        if (active) setCategoriesError(extractError(error));
      });
    return () => {
      active = false;
    };
  }, [categoriesRequestKey]);

  useEffect(() => {
    let active = true;
    api
      .get("/product-filter-options/")
      .then((response) => {
        if (active) setAvailableOptions(response.data);
      })
      .catch(() => {
        if (active) setAvailableOptions(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const sizeOptions = useMemo(
    () => [
      ...new Set([
        ...SIZE_FILTER_OPTIONS,
        ...(availableOptions?.sizes || []).filter(
          (size) => !SIZE_FILTER_OPTIONS.includes(size),
        ),
      ]),
    ],
    [availableOptions],
  );
  const colorOptions = useMemo(
    () => [
      ...new Set([
        ...COLOR_FILTER_OPTIONS,
        ...(availableOptions?.colors || []).filter(
          (color) =>
            !COLOR_FILTER_OPTIONS.some(
              (requestedColor) =>
                requestedColor.toLowerCase() === color.toLowerCase(),
            ),
        ),
      ]),
    ],
    [availableOptions],
  );

  useEffect(() => {
    let active = true;
    const query = {};
    for (const [key, value] of params.entries()) {
      if (value !== "" && key !== "page") query[key] = value;
    }
    query.page = page;
    api
      .get("/products/", { params: query })
      .then((response) => {
        if (!active) return;
        setResult(response.data);
        setLoadedKey(params.toString());
        setState({ loading: false, error: null });
      })
      .catch((error) => {
        if (!active) return;
        setLoadedKey(params.toString());
        setState({ loading: false, error: extractError(error) });
      });

    return () => {
      active = false;
    };
  }, [params, page, requestKey]);

  const activeChips = useMemo(() => {
    const chips = [];
    const current = filtersFromParams(params);
    if (current.search)
      chips.push({ key: "search", label: `Search: ${current.search}` });
    if (current.category) {
      const match = categories.find((cat) => cat.slug === current.category);
      chips.push({
        key: "category",
        label: `Category: ${match?.name || current.category}`,
      });
    }
    if (current.size)
      chips.push({ key: "size", label: `Size: ${current.size}` });
    if (current.color)
      chips.push({ key: "color", label: `Color: ${current.color}` });
    if (current.min_price)
      chips.push({ key: "min_price", label: `Min ₹${current.min_price}` });
    if (current.max_price)
      chips.push({ key: "max_price", label: `Max ₹${current.max_price}` });
    if (current.featured) chips.push({ key: "featured", label: "Featured" });
    return chips;
  }, [params, categories]);

  const applyFilters = (event) => {
    event.preventDefault();
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value === true) next.set(key, "true");
      else if (value !== "" && value !== false) next.set(key, String(value));
    }
    setFiltersOpen(false);
    if (next.toString() !== params.toString()) {
      setState({ loading: true, error: null });
      setParams(next);
    }
  };

  const removeChip = (key) => {
    const next = new URLSearchParams(params);
    next.delete(key);
    next.delete("page");
    setState({ loading: true, error: null });
    setParams(next);
  };

  const changeSort = (sortValue) => {
    const next = new URLSearchParams(params);
    next.set("sort", sortValue);
    next.delete("page");
    setState({ loading: true, error: null });
    setParams(next);
  };

  const selectCategory = (slug) => {
    const next = new URLSearchParams(params);
    if (slug) next.set("category", slug);
    else next.delete("category");
    next.delete("page");
    setState({ loading: true, error: null });
    setParams(next);
  };

  const resetFilters = () => {
    setFilterDraft({ key: "", values: { ...EMPTY_FILTERS } });
    setFiltersOpen(false);
    if (params.toString()) {
      setState({ loading: true, error: null });
      setParams(new URLSearchParams());
    }
  };

  const changePage = (newPage) => {
    const next = new URLSearchParams(params);
    next.set("page", String(newPage));
    setState({ loading: true, error: null });
    setParams(next);
    window.scrollTo(0, 0);
  };

  const update = (field, value) =>
    setFilterDraft({
      key: params.toString(),
      values: { ...filters, [field]: value },
    });

  const updatePriceRange = (handle, value) => {
    const nextMin =
      handle === "min" ? Math.min(value, selectedMaxPrice) : selectedMinPrice;
    const nextMax =
      handle === "max" ? Math.max(value, selectedMinPrice) : selectedMaxPrice;
    setFilterDraft({
      key: params.toString(),
      values: {
        ...filters,
        min_price: nextMin === 0 ? "" : String(nextMin),
        max_price: nextMax === PRICE_RANGE_MAX ? "" : String(nextMax),
      },
    });
  };

  const priceFromPointer = (clientX) => {
    const bounds = sliderTrackRef.current?.getBoundingClientRect();
    if (!bounds?.width) return 0;
    const position = Math.min(
      1,
      Math.max(0, (clientX - bounds.left) / bounds.width),
    );
    return Math.round((position * PRICE_RANGE_MAX) / 50) * 50;
  };

  const handlePricePointerDown = (event) => {
    const value = priceFromPointer(event.clientX);
    const thumb = event.target.closest("[data-price-handle]");
    const handle =
      thumb?.dataset.priceHandle ||
      (Math.abs(value - selectedMinPrice) <= Math.abs(value - selectedMaxPrice)
        ? "min"
        : "max");
    draggingPriceHandleRef.current = handle;
    sliderTrackRef.current.setPointerCapture(event.pointerId);
    priceThumbRefs.current[handle]?.focus();
    updatePriceRange(handle, value);
    event.preventDefault();
  };

  const handlePricePointerMove = (event) => {
    if (!draggingPriceHandleRef.current) return;
    updatePriceRange(
      draggingPriceHandleRef.current,
      priceFromPointer(event.clientX),
    );
    event.preventDefault();
  };

  const handlePriceKeyDown = (event, handle) => {
    const currentValue = handle === "min" ? selectedMinPrice : selectedMaxPrice;
    const lowerBound = handle === "min" ? 0 : selectedMinPrice;
    const upperBound = handle === "min" ? selectedMaxPrice : PRICE_RANGE_MAX;
    let nextValue = currentValue;

    if (event.key === "ArrowRight" || event.key === "ArrowUp") nextValue += 50;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown")
      nextValue -= 50;
    else if (event.key === "PageUp") nextValue += 500;
    else if (event.key === "PageDown") nextValue -= 500;
    else if (event.key === "Home") nextValue = lowerBound;
    else if (event.key === "End") nextValue = upperBound;
    else return;

    event.preventDefault();
    updatePriceRange(
      handle,
      Math.min(upperBound, Math.max(lowerBound, nextValue)),
    );
  };

  const currentSort = params.get("sort") || "newest";
  const activeCategory = params.get("category") || "";
  const isFetching = state.loading || loadedKey !== params.toString();
  const productsGridRef = useRef(null);

  useBatchReveal(productsGridRef, {
    selector: "[data-reveal-card]",
    enabled: !isFetching && !state.error && result.results.length > 0,
    dependencies: [loadedKey, result.results.length],
  });

  return (
    <div>
      <PageHeader
        tone="ink"
        title="Shop all"
        subtitle="Browse activewear and sportswear by fit, color, category, or price."
        breadcrumbs={[{ label: "Home", to: "/" }, { label: "Shop" }]}
      />

      {categories.length > 0 && (
        <div className="border-b-2 border-ink bg-beige">
          <div
            className="mx-auto flex w-full max-w-7xl gap-2 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8"
            role="tablist"
            aria-label="Quick category filter"
          >
            <Button
              type="button"
              role="tab"
              aria-selected={!activeCategory}
              onClick={() => selectCategory("")}
              className={`shrink-0 border px-4 py-2 font-accent text-xs uppercase tracking-[0.12em] transition-colors ${
                !activeCategory
                  ? "border-ink bg-ink text-white"
                  : "border-ink/25 bg-surface-elevated text-ink hover:border-ink"
              }`}
            >
              All
            </Button>
            {categories.map((category) => {
              const selected = activeCategory === category.slug;
              return (
                <Button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => selectCategory(category.slug)}
                  className={`shrink-0 border px-4 py-2 font-accent text-xs uppercase tracking-[0.12em] transition-colors ${
                    selected
                      ? "border-ink bg-ink text-white"
                      : "border-ink/25 bg-surface-elevated text-ink hover:border-ink"
                  }`}
                >
                  {category.name}
                </Button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink pb-4">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls="catalog-filters"
              className="inline-flex min-h-10 items-center gap-2 border border-ink/25 bg-surface-elevated px-3.5 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-surface-muted lg:hidden"
            >
              <FilterIcon className="h-4 w-4" />
              <span>Filters</span>
              {activeChips.length > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center bg-ink px-1 text-xs font-bold leading-none text-white">
                  {activeChips.length}
                </span>
              )}
            </Button>
            <p className="text-sm text-muted tabular-nums" aria-live="polite">
              {isFetching
                ? "Updating..."
                : `${result.count} ${result.count === 1 ? "product" : "products"}`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="toolbar-sort"
              className="font-accent text-xs uppercase tracking-[0.14em] text-muted"
            >
              Sort
            </label>
            <select
              id="toolbar-sort"
              name="toolbar_sort"
              value={currentSort}
              onChange={(event) => changeSort(event.target.value)}
              className="min-h-10 border border-ink/25 bg-surface-elevated px-3 py-1.5 text-sm font-medium text-ink focus:border-primary focus-visible:outline-primary"
            >
              {Object.entries(SORT_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {activeChips.length > 0 && (
          <div
            className="mb-6 flex flex-wrap items-center gap-2"
            aria-label="Active filters"
          >
            {activeChips.map((chip) => (
              <Button
                key={chip.key}
                type="button"
                onClick={() => removeChip(chip.key)}
                aria-label={`Remove filter ${chip.label}`}
                className="inline-flex min-h-8 items-center gap-1.5 border border-ink/25 bg-surface-elevated px-2.5 py-1 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-surface-muted"
              >
                <span>{chip.label}</span>
                <CloseIcon className="h-3.5 w-3.5 text-muted" />
              </Button>
            ))}
            <Button
              type="button"
              onClick={resetFilters}
              className="px-2 py-1 text-xs font-semibold text-primary hover:underline"
            >
              Clear all
            </Button>
          </div>
        )}

        <div className="grid items-start gap-8 lg:grid-cols-[16.5rem_minmax(0,1fr)]">
          <form
            id="catalog-filters"
            onSubmit={applyFilters}
            aria-label="Product filters"
            className={`${filtersOpen ? "block" : "hidden"} space-y-5 border border-ink/20 border-t-4 border-t-ink bg-surface-elevated p-5 lg:sticky lg:top-24 lg:block`}
          >
            <div className="flex items-center justify-between gap-3 border-b border-ink/12 pb-3">
              <h2 className="font-accent text-xs uppercase tracking-[0.16em] text-ink">
                Filter products
              </h2>
              <Button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Reset
              </Button>
            </div>

            {categoriesError && (
              <ErrorState
                message={categoriesError}
                onRetry={() => setCategoriesRequestKey((value) => value + 1)}
              />
            )}

            <div>
              <label
                htmlFor="filter-search"
                className="block text-sm font-semibold text-ink"
              >
                Search
              </label>
              <input
                id="filter-search"
                name="search"
                type="search"
                value={filters.search}
                onChange={(event) => update("search", event.target.value)}
                placeholder="Product name"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="filter-category"
                className="block text-sm font-semibold text-ink"
              >
                Category
              </label>
              <select
                id="filter-category"
                name="category"
                value={filters.category}
                onChange={(event) => update("category", event.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.slug}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="filter-size"
                  className="block text-sm font-semibold text-ink"
                >
                  Size
                </label>
                <select
                  id="filter-size"
                  name="size"
                  value={filters.size}
                  onChange={(event) => update("size", event.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">All sizes</option>
                  {sizeOptions.map((size) => {
                    const inStock = availableOptions?.sizes.includes(size);
                    return (
                      <option
                        key={size}
                        value={size}
                        disabled={availableOptions && !inStock}
                      >
                        {size}
                        {availableOptions && !inStock ? " — Out of stock" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label
                  htmlFor="filter-color"
                  className="block text-sm font-semibold text-ink"
                >
                  Color
                </label>
                <select
                  id="filter-color"
                  name="color"
                  value={filters.color}
                  onChange={(event) => update("color", event.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">All colors</option>
                  {colorOptions.map((color) => {
                    const inStock = availableOptions?.colors.some(
                      (availableColor) =>
                        availableColor.toLowerCase() === color.toLowerCase(),
                    );
                    return (
                      <option
                        key={color}
                        value={color}
                        disabled={availableOptions && !inStock}
                      >
                        {color}
                        {availableOptions && !inStock ? " — Out of stock" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <fieldset>
              <legend className="text-sm font-semibold text-ink">
                Price range
              </legend>
              <div
                className="mt-2 flex items-center justify-between text-sm font-semibold tabular-nums text-ink"
                aria-live="polite"
              >
                <output>₹{formatRupees(selectedMinPrice)}</output>
                <span aria-hidden="true" className="text-muted">
                  –
                </span>
                <output>₹{formatRupees(selectedMaxPrice)}</output>
              </div>
              <div
                ref={sliderTrackRef}
                className="price-range-control relative mt-1 h-8 w-full cursor-pointer"
                onPointerDown={handlePricePointerDown}
                onPointerMove={handlePricePointerMove}
                onPointerUp={() => {
                  draggingPriceHandleRef.current = null;
                }}
                onPointerCancel={() => {
                  draggingPriceHandleRef.current = null;
                }}
              >
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 h-1 w-full -translate-y-1/2 bg-line"
                />
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 h-1 -translate-y-1/2 bg-primary"
                  style={{
                    left: `${(selectedMinPrice / PRICE_RANGE_MAX) * 100}%`,
                    width: `${((selectedMaxPrice - selectedMinPrice) / PRICE_RANGE_MAX) * 100}%`,
                  }}
                />
                <Button
                  ref={(node) => {
                    priceThumbRefs.current.min = node;
                  }}
                  type="button"
                  role="slider"
                  data-price-handle="min"
                  aria-label="Minimum price"
                  aria-describedby="price-range-limits"
                  aria-valuemin="0"
                  aria-valuemax={selectedMaxPrice}
                  aria-valuenow={selectedMinPrice}
                  aria-valuetext={`₹${formatRupees(selectedMinPrice)}`}
                  onKeyDown={(event) => handlePriceKeyDown(event, "min")}
                  className="absolute top-1/2 z-10 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 border border-page bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  style={{
                    left: `${(selectedMinPrice / PRICE_RANGE_MAX) * 100}%`,
                  }}
                />
                <Button
                  ref={(node) => {
                    priceThumbRefs.current.max = node;
                  }}
                  type="button"
                  role="slider"
                  data-price-handle="max"
                  aria-label="Maximum price"
                  aria-describedby="price-range-limits"
                  aria-valuemin={selectedMinPrice}
                  aria-valuemax={PRICE_RANGE_MAX}
                  aria-valuenow={selectedMaxPrice}
                  aria-valuetext={`₹${formatRupees(selectedMaxPrice)}`}
                  onKeyDown={(event) => handlePriceKeyDown(event, "max")}
                  className="absolute top-1/2 z-10 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 border border-page bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  style={{
                    left: `${(selectedMaxPrice / PRICE_RANGE_MAX) * 100}%`,
                  }}
                />
              </div>
              <div
                id="price-range-limits"
                className="flex justify-between text-xs text-muted tabular-nums"
              >
                <span>₹0</span>
                <span>₹{formatRupees(PRICE_RANGE_MAX)}</span>
              </div>
            </fieldset>

            <div>
              <label
                htmlFor="filter-sort"
                className="block text-sm font-semibold text-ink"
              >
                Sort by
              </label>
              <select
                id="filter-sort"
                name="sort"
                value={filters.sort}
                onChange={(event) => update("sort", event.target.value)}
                className={INPUT_CLASS}
              >
                {Object.entries(SORT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <label
              htmlFor="filter-featured"
              className="flex cursor-pointer items-center gap-2.5 text-sm text-ink"
            >
              <input
                id="filter-featured"
                name="featured"
                type="checkbox"
                checked={filters.featured}
                onChange={(event) => update("featured", event.target.checked)}
                className="h-4 w-4 border border-ink/30"
              />
              Featured products only
            </label>

            <Button
              ref={applyBtnRef}
              type="submit"
              variant="primary"
              size="md"
              className="w-full"
            >
              Apply filters
            </Button>
          </form>

          <section aria-label="Products">
            {isFetching && (
              <Loading variant="grid" label="Loading products..." />
            )}
            {!isFetching && state.error && (
              <ErrorState
                message={state.error}
                onRetry={() => {
                  setState({ loading: true, error: null });
                  setRequestKey((value) => value + 1);
                }}
              />
            )}
            {!isFetching &&
              !state.error &&
              (result.results.length ? (
                <>
                  <div
                    ref={productsGridRef}
                    className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 xl:grid-cols-4"
                  >
                    {result.results.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                  {(result.next || result.previous) && (
                    <nav
                      className="mt-10 flex items-center justify-center gap-3 border-t border-ink/12 pt-6"
                      aria-label="Product pages"
                    >
                      <Button
                        type="button"
                        disabled={!result.previous}
                        onClick={() => changePage(page - 1)}
                        className="inline-flex min-h-10 items-center gap-1.5 border border-ink/25 bg-surface-elevated px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-surface-muted disabled:opacity-40"
                      >
                        <ChevronLeftIcon className="h-4 w-4" />
                        <span>Previous</span>
                      </Button>
                      <span
                        className="px-3 font-accent text-xs uppercase tracking-[0.14em] text-muted tabular-nums"
                        aria-current="page"
                      >
                        Page {page}
                      </span>
                      <Button
                        type="button"
                        disabled={!result.next}
                        onClick={() => changePage(page + 1)}
                        className="inline-flex min-h-10 items-center gap-1.5 border border-ink/25 bg-surface-elevated px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-surface-muted disabled:opacity-40"
                      >
                        <span>Next</span>
                        <ChevronRightIcon className="h-4 w-4" />
                      </Button>
                    </nav>
                  )}
                </>
              ) : (
                <EmptyState
                  title="No products found"
                  description="Try changing or clearing your filters to view more gear."
                  action={
                    <Button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex min-h-10 items-center bg-ink px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary"
                    >
                      Clear filters
                    </Button>
                  }
                />
              ))}
          </section>
        </div>
      </div>
    </div>
  );
}
