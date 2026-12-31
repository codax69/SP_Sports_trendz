import Button from './Button'

import { useState } from 'react'

import BrandLogo from './BrandLogo'
import { CheckIcon } from './Icons'

export const AUTH_INPUT_CLASS =
  'mt-1.5 min-h-11 w-full border border-ink/25 bg-surface-elevated px-3 py-2 text-sm font-normal text-ink placeholder:text-muted/60 transition-colors focus:border-primary focus-visible:outline-primary'

const HIGHLIGHTS = [
  'Track active orders and shipments',
  'Manage saved delivery addresses',
  'Move cleanly through checkout',
]

export function PasswordInput({
  id,
  name = 'password',
  value,
  onChange,
  required = true,
  minLength,
  autoComplete,
  placeholder,
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative mt-1.5">
      <input
        id={id}
        name={name}
        type={visible ? 'text' : 'password'}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="min-h-11 w-full border border-ink/25 bg-surface-elevated py-2 pl-3 pr-16 text-sm font-normal text-ink placeholder:text-muted/60 transition-colors focus:border-primary focus-visible:outline-primary"
      />
      <Button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex items-center px-3 font-accent text-[0.68rem] uppercase tracking-[0.12em] text-muted transition-colors hover:text-ink focus-visible:outline-primary"
      >
        {visible ? 'Hide' : 'Show'}
      </Button>
    </div>
  )
}

export default function AuthLayout({
  title,
  subtitle,
  status,
  error,
  children,
  footer,
}) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto grid max-w-5xl overflow-hidden border-2 border-ink bg-surface-elevated lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="relative isolate hidden flex-col justify-between overflow-hidden bg-ink p-10 text-white lg:flex">
          <svg
            aria-hidden="true"
            viewBox="0 0 420 520"
            preserveAspectRatio="xMidYMid slice"
            fill="none"
            className="pointer-events-none absolute inset-0 z-0 h-full w-full"
          >
            <polygon points="220,-20 410,-20 300,540 110,540" fill="#004e89" fillOpacity="0.28" />
            <polygon points="340,-20 420,-20 310,540 230,540" fill="#ff6b35" fillOpacity="0.2" />
            <polygon points="-10,455 240,455 232,472 -18,472" fill="#ff6b35" fillOpacity="0.85" />
          </svg>

          <div className="relative z-10">
            <BrandLogo tone="light" size="footer" className="text-white" />
          </div>

          <div className="relative z-10 my-12">
            <h2 className="font-heading text-4xl font-bold uppercase leading-[1.02] text-white">
              Gear up fast.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/80">
              Sign in to check order status, update delivery addresses, and place your next sportswear order.
            </p>

            <ul className="mt-8 space-y-3 border-t border-white/20 pt-6 text-sm text-white/90">
              {HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <CheckIcon className="h-4 w-4 shrink-0 text-atomic-tangerine" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative z-10 font-accent text-[0.68rem] uppercase tracking-[0.2em] text-white/60">
            SP Sports Trendz
          </p>
        </aside>

        <section className="border-t-4 border-t-atomic-tangerine-300 p-6 sm:p-10 lg:border-l-2 lg:border-l-ink lg:border-t-0">
          <h1 className="font-heading text-2xl font-bold uppercase text-ink sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>}

          {error && <div className="mt-5">{error}</div>}
          {status && <div className="mt-5">{status}</div>}

          <div className="mt-6">{children}</div>

          {footer && <div className="mt-6 border-t border-ink/15 pt-5">{footer}</div>}
        </section>
      </div>
    </div>
  )
}
