import { useEffect, useState } from 'react'
import { request } from './api/client'
import type { Application } from './types'

// `base` is '/applications' (signed in) or '/demo/applications' (public demo):
// both return the same shape, so one hook serves both modes.
export function useApplications(base: string) {
  const [applications, setApplications] = useState<Application[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    // Abort on unmount or when `base` changes, so a slow earlier response
    // can never overwrite a newer one. StrictMode's double-mount in dev
    // exercises exactly this path.
    const controller = new AbortController()
    request<Application[]>(base, { signal: controller.signal }).then(setApplications, (err: Error) => {
      if (err.name !== 'AbortError') setError(err.message)
    })
    return () => controller.abort()
  }, [base])

  return { applications, error }
}
