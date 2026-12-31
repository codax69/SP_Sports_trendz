import { useCallback, useEffect, useState } from 'react'

import { api, extractError } from '../api/client'

export function useAdminData(url, params = {}) {
  const paramKey = JSON.stringify(params)
  const requestKey = `${url}?${paramKey}`
  const [reloadKey, setReloadKey] = useState(0)
  const [result, setResult] = useState({ key: null, data: null, error: '' })

  useEffect(() => {
    let active = true
    api
      .get(url, { params: JSON.parse(paramKey) })
      .then((response) => {
        if (active) setResult({ key: requestKey, data: response.data, error: '' })
      })
      .catch((err) => {
        if (active) {
          setResult({
            key: requestKey,
            data: null,
            error: extractError(err, 'Unable to load data.'),
          })
        }
      })
    return () => {
      active = false
    }
  }, [url, paramKey, requestKey, reloadKey])

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])
  const setData = useCallback(
    (data) => setResult({ key: requestKey, data, error: '' }),
    [requestKey],
  )

  const current = result.key === requestKey ? result : { data: null, error: '' }

  return {
    data: current.data,
    loading: result.key !== requestKey,
    error: current.error,
    reload,
    setData,
  }
}
