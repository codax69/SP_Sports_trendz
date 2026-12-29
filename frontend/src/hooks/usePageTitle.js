import { useEffect } from 'react'

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | My Clothes` : 'My Clothes'
  }, [title])
}
