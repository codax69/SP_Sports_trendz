import { Link } from "react-router-dom";

import { useGsapButton } from "../hooks/useGsapButton";
import { usePageTitle } from "../hooks/usePageTitle";

export default function NotFound() {
  usePageTitle("Page not found");
  const shopRef = useGsapButton({ hoverScale: 1.02 });

  return (
    <section className="relative isolate flex min-h-[70vh] w-full items-center overflow-hidden bg-ink py-20 text-white">
      <svg
        aria-hidden="true"
        viewBox="0 0 800 500"
        preserveAspectRatio="xMaxYMid slice"
        fill="none"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      >
        <polygon
          points="480,-20 720,-20 600,520 360,520"
          fill="#004e89"
          fillOpacity="0.28"
        />
        <polygon
          points="640,-20 760,-20 640,520 520,520"
          fill="#ff6b35"
          fillOpacity="0.22"
        />
      </svg>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="font-heading text-7xl font-bold leading-none text-white sm:text-9xl">
          404
        </p>
        <div
          className="mt-6 h-1.5 w-24 -skew-x-12 bg-atomic-tangerine"
          aria-hidden="true"
        />
        <h1 className="font-heading mt-6 text-2xl font-bold uppercase text-white sm:text-4xl">
          Page not found
        </h1>
        <p className="mt-3 max-w-prose text-base leading-relaxed text-white/75">
          The page you are looking for does not exist or may have moved.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            ref={shopRef}
            to="/products"
            className="inline-flex min-h-12 items-center justify-center bg-atomic-tangerine-300 px-6 py-3 text-sm font-bold uppercase tracking-[0.06em] text-white transition-colors hover:bg-atomic-tangerine-400 focus-visible:outline-white motion-reduce:transition-none"
          >
            Shop sportswear
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-12 items-center justify-center border border-white/50 px-6 py-3 text-sm font-bold uppercase tracking-[0.06em] text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-white"
          >
            Go home
          </Link>
        </div>
      </div>
    </section>
  );
}
