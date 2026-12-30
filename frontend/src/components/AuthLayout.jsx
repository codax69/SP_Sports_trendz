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
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex items-center px-3 font-accent text-[0.68rem] uppercase tracking-[0.12em] text-muted transition-colors hover:text-ink focus-visible:outline-primary"
      >
        {visible ? 'Hide' : 'Show'}
      </button>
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
    <div className="mx-auto grid max-w-5xl overflow-hidden border border-ink/15 bg-surface-elevated lg:grid-cols-[0.95fr_1.05fr]">
      <aside className="hidden flex-col justify-between bg-ink p-10 text-white lg:flex">
        <BrandLogo tone="light" size="footer" className="text-white" />

        <div className="my-12">
          <h2 className="font-heading text-3xl font-bold leading-tight text-white">
            Gear up fast.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">
            Sign in to check order status, update delivery addresses, and place your next sportswear order.
          </p>

          <ul className="mt-8 space-y-3 border-t border-white/15 pt-6 text-sm text-white/85">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-center gap-3">
                <CheckIcon className="h-4 w-4 shrink-0 text-atomic-tangerine" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="font-accent text-[0.68rem] uppercase tracking-[0.18em] text-white/50">
          SP Sports Trendz
        </p>
      </aside>

      <section className="p-6 sm:p-10">
        <h1 className="font-heading text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>}

        {error && <div className="mt-5">{error}</div>}
        {status && <div className="mt-5">{status}</div>}

        <div className="mt-6">{children}</div>

        {footer && <div className="mt-6 border-t border-ink/12 pt-5">{footer}</div>}
      </section>
    </div>
  )
}
