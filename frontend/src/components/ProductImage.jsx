import { useState } from 'react'

import { getImageUrl } from '../utils/format'

const FALLBACK_IMAGE = '/images/placeholder.svg'

export default function ProductImage({ src, alt, className = '', loading = 'lazy', onLoad }) {
  const imageUrl = getImageUrl(src)
  const [failedUrl, setFailedUrl] = useState('')
  const failed = failedUrl === imageUrl

  return (
    <img
      src={failed ? FALLBACK_IMAGE : imageUrl}
      alt={alt}
      loading={loading}
      className={className}
      onLoad={onLoad}
      onError={() => setFailedUrl(imageUrl)}
    />
  )
}
