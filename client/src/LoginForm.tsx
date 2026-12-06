import { useState, type FormEvent } from 'react'
import { request } from './api/client'

export default function LoginForm({ onSignedIn }: { onSignedIn: () => void }) {
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    // Uncontrolled inputs: the browser holds the values, we read them once on submit.
    const { email, password } = Object.fromEntries(new FormData(e.currentTarget))
    try {
      await request('/auth/login', { method: 'POST', body: { email, password } })
      onSignedIn()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password" required />
      <button>Sign in</button>
      {error && <p role="alert">{error}</p>}
      <p>
        <a href="/demo">View the demo</a>
      </p>
    </form>
  )
}
