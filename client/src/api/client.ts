// A deliberately small wrapper around fetch. It exists to centralize three
// things every call needs: sending the session cookie, JSON in/out, and
// turning non-2xx responses into a typed error the UI can catch.

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

export async function request<T>(
  path: string,
  { method = 'GET', body, signal }: RequestOptions = {},
): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    // Same-origin via the Vite proxy, so cookies are sent by default; this
    // makes the intent explicit and keeps it working if the API moves origin.
    credentials: 'include',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  })

  if (!res.ok) {
    // An expired session mid-use: reload, and Gate's /auth/me check will
    // show the login form. Auth calls are exempt, or a wrong password (or
    // the first /auth/me check) would reload forever.
    if (res.status === 401 && !path.startsWith('/auth')) window.location.reload()
    // The server replies { error: string } on failures; fall back to the
    // status text if the body isn't JSON (e.g. a proxy error page).
    const data = (await res.json().catch(() => null)) as { error?: string } | null
    throw new ApiError(res.status, data?.error ?? res.statusText)
  }

  // 204 No Content (DELETE) has no body to parse.
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}
