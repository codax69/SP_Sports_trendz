import { forwardRef } from 'react'

const BASE_CLASS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed motion-reduce:transition-none'

const VARIANT_CLASSES = {
  primary:
    'inline-flex items-center justify-center gap-2 border-2 border-ink bg-pink text-ink transition-colors hover:bg-butter focus-visible:outline-cobalt disabled:opacity-60',
  secondary:
    'inline-flex items-center justify-center gap-2 border-2 border-ink bg-surface-elevated text-ink transition-colors hover:bg-ink hover:text-chalk focus-visible:outline-pink disabled:opacity-60',
  danger:
    'inline-flex items-center justify-center gap-2 border-2 border-ink bg-danger text-white transition-colors hover:bg-danger-hover focus-visible:outline-danger disabled:opacity-60',
  dangerOutline:
    'inline-flex items-center justify-center gap-2 border-2 border-danger text-danger transition-colors hover:bg-danger/10 focus-visible:outline-danger disabled:opacity-50',
  dangerText:
    'text-danger transition-colors hover:underline focus-visible:outline-danger disabled:opacity-50',
  ghost:
    'text-ink transition-colors hover:bg-surface-muted focus-visible:outline-pink disabled:opacity-50',
  text: 'text-cobalt transition-colors hover:underline focus-visible:outline-pink disabled:opacity-50',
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
