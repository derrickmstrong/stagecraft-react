import { useEffect, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { request } from './api/client'
import ApplicationList from './ApplicationList'
import LoginForm from './LoginForm'

const Title = () => (
  <div className="flex items-center gap-3">
    <span className="grid size-9 place-items-center rounded-lg bg-primary font-bold text-primary-foreground">S</span>
    <h1 className="text-2xl font-semibold tracking-tight">Stagecraft</h1>
  </div>
)

// Title on the left, one optional action on the right.
function Header({ children }: { children?: ReactNode }) {
  return (
    <header className="mb-6 flex items-center justify-between border-b pb-4">
      <Title />
      {children}
    </header>
  )
}

// Session state: null while we ask the server, then true/false.
function Gate() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null)

  useEffect(() => {
    request('/auth/me').then(
      () => setSignedIn(true),
      () => setSignedIn(false),
    )
  }, [])

  const logout = () => request('/auth/logout', { method: 'POST' }).then(() => setSignedIn(false))

  // The login screen is the only centered page. 3rem is <main>'s vertical padding.
  if (signedIn === false) {
    return (
      <div className="flex min-h-[calc(100svh-3rem)] flex-col items-center justify-center gap-6">
        <Title />
        <p className="-mt-3 text-sm text-muted-foreground">A multi-stage record tracker</p>
        <Card className="w-full max-w-sm">
          <CardContent>
            <LoginForm onSignedIn={() => setSignedIn(true)} />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <>
      <Header>{signedIn && <Button variant="ghost" onClick={logout}>Sign out</Button>}</Header>
      {signedIn ? <ApplicationList base="/applications" /> : <p className="text-sm text-muted-foreground">Loading…</p>}
    </>
  )
}

function App() {
  // Two modes, no router needed: /demo is public and unauthenticated.
  const isDemo = window.location.pathname === '/demo'

  return (
    <main className="mx-auto max-w-8xl p-6">
      {isDemo ? (
        <>
          <Header>
            <Button variant="ghost" asChild>
              <a href="/">Sign in</a>
            </Button>
          </Header>
          <p className="mb-4 text-sm text-muted-foreground">Demo data, reset nightly.</p>
          <ApplicationList base="/demo/applications" />
        </>
      ) : (
        <Gate />
      )}
    </main>
  )
}

export default App
