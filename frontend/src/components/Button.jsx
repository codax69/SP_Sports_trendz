import { forwardRef } from 'react'

const BASE_CLASS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed motion-reduce:transition-none'

const VARIANT_CLASSES = {
  primary:
    'inline-flex items-center justify-center gap-2 bg-atomic-tangerine-300 text-white transition-colors hover:bg-atomic-tangerine-200 focus-visible:outline-primary disabled:opacity-60',
  secondary:
    'inline-flex items-center justify-center gap-2 border border-ink/25 bg-surface-elevated text-ink transition-colors hover:border-ink hover:bg-surface-muted focus-visible:outline-primary disabled:opacity-60',
  danger:
    'inline-flex items-center justify-center gap-2 bg-danger text-white transition-colors hover:bg-danger-hover focus-visible:outline-danger disabled:opacity-60',
  dangerOutline:
    'inline-flex items-center justify-center gap-2 border border-danger/40 text-danger transition-colors hover:bg-danger/5 focus-visible:outline-danger disabled:opacity-50',
  dangerText:
    'text-danger transition-colors hover:underline focus-visible:outline-danger disabled:opacity-50',
  ghost:
    'text-ink transition-colors hover:bg-surface-muted focus-visible:outline-primary disabled:opacity-50',
  text: 'text-primary transition-colors hover:underline focus-visible:outline-primary disabled:opacity-50',
  custom: '',
}

const SIZE_CLASSES = {
  sm: 'min-h-10 px-4 py-2 text-sm font-semibold',
  md: 'min-h-11 px-5 py-2.5 text-sm font-semibold',
  lg: 'min-h-12 px-6 py-3 text-sm font-bold',
}

const Button = forwardRef(function Button(
  {
    type = 'button',
    variant = 'custom',
    size,
    className = '',
    ...props
  },
  ref,
) {
  const classes = [
    BASE_CLASS,
    VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.custom,
    size ? SIZE_CLASSES[size] : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return <button ref={ref} type={type} className={classes} {...props} />
})

export default Button
