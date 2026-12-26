import { onAuthStateChanged, type User } from 'firebase/auth'
import { useEffect, useState, type ReactNode } from 'react'
import { emailToAccount } from './auth'
import { AuthContext, type AuthState } from './authContext'
import { getFirebaseAuth, isFirebaseConfigured } from './firebase'
import { completeGoogleRedirect, isCheckingGoogleSignIn, onGoogleCheckDone } from './googleAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(isFirebaseConfigured ? { status: 'loading' } : { status: 'unconfigured' })

  useEffect(() => {
    if (!isFirebaseConfigured) return
    const auth = getFirebaseAuth()
    const apply = (user: User | null) => {
      // Google 로그인 직후 연결 여부를 확인하는 동안에는 앱 화면을 열지 않는다.
      if (user && isCheckingGoogleSignIn()) return
      setState(user ? { status: 'signedIn', user, uid: user.uid, account: emailToAccount(user.email) } : { status: 'signedOut' })
    }
    const offAuth = onAuthStateChanged(auth, apply)
    const offCheck = onGoogleCheckDone(() => apply(auth.currentUser))
    // 팝업이 막혀 리디렉션으로 Google에 다녀왔으면 결과를 마무리한다.
    void completeGoogleRedirect()
    return () => {
      offAuth()
      offCheck()
    }
  }, [])

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}
