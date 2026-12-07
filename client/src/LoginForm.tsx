import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
    <form onSubmit={handleSubmit} className="mx-auto grid w-full max-w-sm gap-3">
      <Input name="email" type="email" placeholder="Email" required />
      <Input name="password" type="password" placeholder="Password" required />
      <Button>Sign in</Button>
      {error && <p role="alert" className="text-center text-sm text-destructive">{error}</p>}
      <a href="/demo" className="text-center text-sm text-muted-foreground underline underline-offset-4">View the demo</a>
    </form>
  )
}
