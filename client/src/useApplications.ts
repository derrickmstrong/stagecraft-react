import { useEffect, useState } from 'react'
import { request } from './api/client'
import type { Application, ApplicationInput } from './types'

// `base` is '/applications' (signed in) or '/demo/applications' (public demo):
// both return the same shape, so one hook serves both modes.
export function useApplications(base: string) {
  const [applications, setApplications] = useState<Application[] | null>(null)
  const [error, setError] = useState('')
  // Bumping this re-runs the fetch effect; that is how a save refreshes the list.
  const [version, setVersion] = useState(0)

  useEffect(() => {
    // Abort on unmount or when the deps change, so a slow earlier response
    // can never overwrite a newer one. StrictMode's double-mount in dev
    // exercises exactly this path.
    const controller = new AbortController()
    request<Application[]>(base, { signal: controller.signal }).then(setApplications, (err: Error) => {
      if (err.name !== 'AbortError') setError(err.message)
    })
    return () => controller.abort()
  }, [base, version])

  // Create when there is no id, update when there is. Refetching (rather than
  // patching local state) keeps the list in the server's order.
  async function save(input: ApplicationInput, id?: number) {
    await request(id ? `${base}/${id}` : base, { method: id ? 'PATCH' : 'POST', body: input })
    setVersion((v) => v + 1)
  }

  async function remove(id: number) {
    await request(`${base}/${id}`, { method: 'DELETE' })
    setVersion((v) => v + 1)
  }

  return { applications, error, save, remove }
}
