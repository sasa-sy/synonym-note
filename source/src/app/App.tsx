import { AuthProvider } from '../data/AuthProvider'
import { useAuth } from '../data/authContext'
import { AccessGate } from '../pages/login/AccessGate'
import { LoadingScreen, LoginPage } from '../pages/login/LoginPage'
import { SynonymsPage } from '../pages/synonyms/SynonymsPage'
import { UpdatePrompt } from './UpdatePrompt'

export function App() {
  return (
    <AuthProvider>
      <Screen />
      <UpdatePrompt />
    </AuthProvider>
  )
}

function Screen() {
  const auth = useAuth()
  if (auth.status === 'signedOut') return <LoginPage />
  if (auth.status !== 'signedIn') return <LoadingScreen />
  return (
    <AccessGate uid={auth.uid} user={auth.user}>
      <main className="shell__main">
        <SynonymsPage />
      </main>
    </AccessGate>
  )
}
