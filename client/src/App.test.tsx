import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const api = vi.hoisted(() => ({ request: vi.fn() }))
vi.mock('./api/client', () => api)
// The list has its own tests; here it only needs to show which API it was given.
vi.mock('./ApplicationList', () => ({ default: ({ base }: { base: string }) => <p>List for {base}</p> }))

// Pretend to be a server: sessionActive says whether the cookie is valid.
let sessionActive: boolean
beforeEach(() => {
  sessionActive = true
  api.request.mockReset().mockImplementation(async (path: string) => {
    if (path === '/auth/me' && !sessionActive) throw new Error('Not authenticated')
    if (path === '/auth/login') sessionActive = true
    if (path === '/auth/logout') sessionActive = false
    return { ok: true }
  })
})
afterEach(() => window.history.pushState({}, '', '/'))

describe('App with a session gate', () => {
  it('shows Loading while it asks the server, then the list and a Sign out button', async () => {
    render(<App />)
    expect(screen.getByText('Loading…')).toBeInTheDocument()
    expect(await screen.findByText('List for /applications')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
    expect(api.request).toHaveBeenCalledWith('/auth/me')
  })

  it('shows the login form, not the list, when there is no session', async () => {
    sessionActive = false
    render(<App />)
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.getByText('A multi-stage record tracker')).toBeInTheDocument()
    expect(screen.queryByText(/List for/)).not.toBeInTheDocument()
  })

  it('shows the list after signing in', async () => {
    sessionActive = false
    const user = userEvent.setup()
    render(<App />)
    await user.type(await screen.findByPlaceholderText('Email'), 'me@example.com')
    await user.type(screen.getByPlaceholderText('Password'), 'hunter2')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('List for /applications')).toBeInTheDocument()
  })

  it('goes back to the login form after signing out', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Sign out' }))
    expect(api.request).toHaveBeenCalledWith('/auth/logout', { method: 'POST' })
    expect(await screen.findByPlaceholderText('Email')).toBeInTheDocument()
    expect(screen.queryByText(/List for/)).not.toBeInTheDocument()
  })
})

describe('App at /demo', () => {
  it('shows the demo list with no sign-in check, and a way to the real login', async () => {
    window.history.pushState({}, '', '/demo')
    render(<App />)
    expect(screen.getByText('List for /demo/applications')).toBeInTheDocument()
    expect(screen.getByText('Demo data, reset nightly.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/')
    expect(api.request).not.toHaveBeenCalled()
  })
})
