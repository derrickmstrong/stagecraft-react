import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, request } from './client'

const reply = (status: number, body?: unknown) =>
  vi.fn().mockResolvedValue(new Response(body === undefined ? null : JSON.stringify(body), { status, statusText: 'Nope' }))

const reload = vi.fn()

beforeEach(() => {
  reload.mockClear()
  vi.stubGlobal('location', { ...window.location, reload })
})
afterEach(() => vi.unstubAllGlobals())

describe('request', () => {
  it('calls the /api path with the session cookie and parses the JSON reply', async () => {
    const fetch = reply(200, [{ id: 1 }])
    vi.stubGlobal('fetch', fetch)
    await expect(request('/applications')).resolves.toEqual([{ id: 1 }])
    expect(fetch).toHaveBeenCalledWith('/api/applications', expect.objectContaining({ method: 'GET', credentials: 'include' }))
  })

  it('sends a body as JSON', async () => {
    const fetch = reply(201, { id: 2 })
    vi.stubGlobal('fetch', fetch)
    await request('/applications', { method: 'POST', body: { company: 'Acme' } })
    expect(fetch).toHaveBeenCalledWith(
      '/api/applications',
      expect.objectContaining({ method: 'POST', body: '{"company":"Acme"}', headers: { 'Content-Type': 'application/json' } }),
    )
  })

  it('returns nothing for 204 No Content', async () => {
    vi.stubGlobal('fetch', reply(204))
    await expect(request('/applications/1', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it("throws an ApiError carrying the server's message and status", async () => {
    vi.stubGlobal('fetch', reply(400, { error: 'company is required' }))
    const error = await request('/applications', { method: 'POST', body: {} }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 400, message: 'company is required' })
  })

  it('falls back to the status text when the error body is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502, statusText: 'Bad Gateway' })))
    await expect(request('/applications')).rejects.toMatchObject({ status: 502, message: 'Bad Gateway' })
  })

  it('reloads the page when the session has expired', async () => {
    vi.stubGlobal('fetch', reply(401, { error: 'Session expired or invalid' }))
    await request('/applications').catch(() => {})
    expect(reload).toHaveBeenCalledOnce()
  })

  it('does not reload on a 401 from the auth routes (a wrong password, or the first /auth/me check)', async () => {
    vi.stubGlobal('fetch', reply(401, { error: 'Invalid email or password' }))
    await expect(request('/auth/login', { method: 'POST', body: {} })).rejects.toMatchObject({ status: 401 })
    expect(reload).not.toHaveBeenCalled()
  })
})
