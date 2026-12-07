import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LoginForm from './LoginForm'

const api = vi.hoisted(() => ({ request: vi.fn() }))
vi.mock('./api/client', () => api)

beforeEach(() => api.request.mockReset())

async function submit() {
  const user = userEvent.setup()
  const onSignedIn = vi.fn()
  render(<LoginForm onSignedIn={onSignedIn} />)
  await user.type(screen.getByPlaceholderText('Email'), 'me@example.com')
  await user.type(screen.getByPlaceholderText('Password'), 'hunter2')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  return onSignedIn
}

describe('LoginForm', () => {
  it('sends the email and password, then reports that it signed in', async () => {
    api.request.mockResolvedValue({ ok: true })
    const onSignedIn = await submit()
    expect(api.request).toHaveBeenCalledWith('/auth/login', { method: 'POST', body: { email: 'me@example.com', password: 'hunter2' } })
    expect(onSignedIn).toHaveBeenCalledOnce()
  })

  it("shows the server's message and does not sign in when the login fails", async () => {
    api.request.mockRejectedValueOnce(new Error('Invalid email or password'))
    const onSignedIn = await submit()
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
    expect(onSignedIn).not.toHaveBeenCalled()
  })

  it('links to the demo', () => {
    render(<LoginForm onSignedIn={() => {}} />)
    expect(screen.getByRole('link', { name: 'View the demo' })).toHaveAttribute('href', '/demo')
  })
})
