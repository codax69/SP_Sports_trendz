/**
 * SP Sports Trendz geometric monogram mark + wordmark lockup.
 * Flat vector geometry only (no gradients or blurs) so it scales cleanly
 * from favicon size to hero/footer lockups on both light and dark surfaces.
 */
export function BrandMark({ tone = 'dark', className = 'h-9 w-auto' }) {
  const accent = tone === 'light' ? '#ff6b35' : '#b83100'

  return (
    <svg
      viewBox="0 0 58 46"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <g transform="translate(10 3) skewX(-12)">
        {/* Geometric S */}
        <path
          d="M 4 0 H 20 V 6 H 6 V 13 H 20 V 28 L 16 32 H 0 V 26 H 14 V 19 H 0 V 4 Z"
          fill="currentColor"
        />
        {/* Geometric P */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M 24 0 H 40 L 44 4 V 15 L 40 19 H 30 V 32 H 24 Z M 30 6 V 13 H 38 V 6 Z"
          fill="currentColor"
        />
        {/* Speed accent bar */}
        <path d="M 0 35.5 H 44 L 41 39 H 0 Z" fill={accent} />
      </g>
    </svg>
  )
}

export default function BrandLogo({
  tone = 'dark',
  size = 'header',
  showWordmark = true,
  className = '',
}) {
  const markSize = size === 'footer' ? 'h-10 w-auto shrink-0' : 'h-8 w-auto shrink-0 sm:h-9'
  const topLineSize = size === 'footer' ? 'text-base' : 'text-[0.68rem] sm:text-xs'
  const bottomLineSize = size === 'footer' ? 'text-xs tracking-[0.34em]' : 'text-[0.58rem] tracking-[0.3em] sm:text-[0.64rem]'
  const accentText = tone === 'light' ? 'text-atomic-tangerine' : 'text-atomic-tangerine-300'

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark tone={tone} className={markSize} />
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className={`font-heading uppercase whitespace-nowrap ${topLineSize}`}>
            SP Sports
          </span>
          <span className={`mt-1 font-accent uppercase whitespace-nowrap ${bottomLineSize} ${accentText}`}>
            Trendz
          </span>
        </span>
      )}
    </span>
  )
}
