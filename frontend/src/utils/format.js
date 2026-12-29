const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

export function formatPrice(value) {
  const number = Number(value ?? 0)
  return Number.isFinite(number) ? inr.format(number) : inr.format(0)
}

export function formatDate(value) {
  if (!value) return ''
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export function getImageUrl(url) {
  const fallback = '/images/placeholder.svg'
  if (typeof url !== 'string' || !url.trim()) return fallback

  const value = url.trim()
  if (value.startsWith('//') || value.startsWith('/\\')) return fallback
  if (value.startsWith('/')) return value

  try {
    const parsed = new URL(value)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href
  } catch {
    if (!value.includes(':') && !value.includes('\\')) return `/images/${value.replace(/^\/+/, '')}`
  }

  return fallback
}

export function getSafeNextPath(value, fallback = '/') {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return fallback
  }
  try {
    const parsed = new URL(value, window.location.origin)
    if (parsed.origin !== window.location.origin) return fallback
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return fallback
  }
}

export function getSafeExternalUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null
  } catch {
    return null
  }
}

export function readableStatus(value) {
  if (!value) return ''
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}
