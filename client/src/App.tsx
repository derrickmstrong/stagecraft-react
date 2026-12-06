import { useEffect, useState } from 'react'
import { request } from './api/client'
import ApplicationList from './ApplicationList'
import LoginForm from './LoginForm'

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

  if (signedIn === null) return <p>Loading…</p>
  if (!signedIn) return <LoginForm onSignedIn={() => setSignedIn(true)} />
  return (
    <>
      <button onClick={logout}>Sign out</button>
      <ApplicationList base="/applications" />
    </>
  )
}

function App() {
  // Two modes, no router needed: /demo is public and unauthenticated.
  const isDemo = window.location.pathname === '/demo'

  return (
    <main>
      <h1>Stagecraft</h1>
      {isDemo ? (
        <>
          <p>Demo data, reset nightly.</p>
          <ApplicationList base="/demo/applications" />
        </>
      ) : (
        <Gate />
      )}
    </main>
  )
}

export default App
