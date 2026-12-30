const DEFAULT_ITEMS = [
  'SP Sports Trendz',
  'Built to move',
  '50 active pieces',
  '5 categories',
  'Daily training',
  'Match day ready',
]

const TONE_CLASSES = {
  tangerine: 'border-y border-ink/20 bg-atomic-tangerine-300 text-white',
  ink: 'border-y border-white/15 bg-ink text-white',
  azure: 'border-y border-ink/20 bg-primary text-white',
}

export default function TickerBand({
  items = DEFAULT_ITEMS,
  tone = 'tangerine',
  label = 'Brand highlights',
}) {
  const repeated = [...items, ...items]

  return (
    <div
      role="region"
      aria-label={label}
      className={`w-full overflow-hidden py-3 ${TONE_CLASSES[tone] || TONE_CLASSES.tangerine}`}
    >
      <div className="animate-marquee items-center gap-8 whitespace-nowrap px-4">
        {repeated.map((text, index) => (
          <span
            key={`${text}-${index}`}
            aria-hidden={index >= items.length ? 'true' : undefined}
            className="inline-flex items-center gap-8 font-accent text-xs uppercase tracking-[0.22em] sm:text-sm"
          >
            <span>{text}</span>
            <span
              aria-hidden="true"
              className="inline-block h-2 w-2 -skew-x-12 bg-current opacity-70"
            />
          </span>
        ))}
      </div>
    </div>
  )
}
