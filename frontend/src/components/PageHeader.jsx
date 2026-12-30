import { Link } from 'react-router-dom'

import { ChevronRightIcon } from './Icons'

const TONES = {
  ink: {
    section: 'border-b-2 border-atomic-tangerine-300 bg-ink text-white',
    crumb: 'text-white/65',
    crumbHover: 'hover:text-white focus-visible:outline-white',
    crumbCurrent: 'text-white',
    crumbIcon: 'text-white/35',
    subtitle: 'text-white/75',
    slashPrimary: '#004e89',
    slashAccent: '#ff6b35',
    slashOpacity: '0.45',
  },
  azure: {
    section: 'border-b-2 border-ink bg-primary text-white',
    crumb: 'text-white/75',
    crumbHover: 'hover:text-white focus-visible:outline-white',
    crumbCurrent: 'text-white',
    crumbIcon: 'text-white/40',
    subtitle: 'text-white/80',
    slashPrimary: '#00101c',
    slashAccent: '#ff6b35',
    slashOpacity: '0.32',
  },
  tangerine: {
    section: 'border-b-2 border-ink bg-atomic-tangerine-300 text-white',
    crumb: 'text-white/80',
    crumbHover: 'hover:text-white focus-visible:outline-white',
    crumbCurrent: 'text-white',
    crumbIcon: 'text-white/45',
    subtitle: 'text-white/90',
    slashPrimary: '#00101c',
    slashAccent: '#fcfcf6',
    slashOpacity: '0.28',
  },
  beige: {
    section: 'border-b-2 border-ink bg-beige text-ink',
    crumb: 'text-muted',
    crumbHover: 'hover:text-ink focus-visible:outline-primary',
    crumbCurrent: 'text-ink',
    crumbIcon: 'text-ink/35',
    subtitle: 'text-muted',
    slashPrimary: '#004e89',
    slashAccent: '#b83100',
    slashOpacity: '0.18',
  },
}

export default function PageHeader({
  title,
  subtitle,
  breadcrumbs = [],
  action,
  tone = 'ink',
  compact = false,
}) {
  const styles = TONES[tone] || TONES.ink

  return (
    <header className={`relative isolate overflow-hidden ${styles.section}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 420 200"
        preserveAspectRatio="xMaxYMid slice"
        fill="none"
        className="pointer-events-none absolute inset-y-0 right-0 z-0 h-full w-1/2 max-w-lg"
      >
        <polygon
          points="140,-10 310,-10 250,210 80,210"
          fill={styles.slashPrimary}
          fillOpacity={styles.slashOpacity}
        />
        <polygon
          points="330,-10 390,-10 330,210 270,210"
          fill={styles.slashAccent}
          fillOpacity="0.35"
        />
      </svg>

      <div
        className={`relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 ${
          compact ? 'py-6 sm:py-8' : 'py-10 sm:py-14'
        }`}
      >
        {breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-3">
            <ol className={`flex flex-wrap items-center gap-1.5 font-accent text-xs uppercase tracking-[0.14em] ${styles.crumb}`}>
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1
                return (
                  <li key={`${crumb.label}-${index}`} className="inline-flex items-center gap-1.5">
                    {crumb.to && !isLast ? (
                      <Link to={crumb.to} className={`transition-colors ${styles.crumbHover}`}>
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        className={isLast ? styles.crumbCurrent : ''}
                        aria-current={isLast ? 'page' : undefined}
                      >
                        {crumb.label}
                      </span>
                    )}
                    {!isLast && <ChevronRightIcon className={`h-3.5 w-3.5 ${styles.crumbIcon}`} />}
                  </li>
                )
              })}
            </ol>
          </nav>
        )}

        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1
              className={`font-heading font-bold uppercase leading-[1.02] ${
                compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-5xl'
              }`}
            >
              {title}
            </h1>
            {subtitle && (
              <p className={`mt-3 max-w-prose text-sm leading-relaxed sm:text-base ${styles.subtitle}`}>
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      </div>
    </header>
  )
}
