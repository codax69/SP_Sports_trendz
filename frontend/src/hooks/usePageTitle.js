import { useEffect } from 'react'

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | SP Sports Trendz` : 'SP Sports Trendz'
  }, [title])
}
