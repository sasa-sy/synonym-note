import type { User } from 'firebase/auth'
import { createContext, useContext } from 'react'

export type AuthState =
  | { status: 'unconfigured' }
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: User; uid: string; account: string }

export const AuthContext = createContext<AuthState>({ status: 'loading' })

export function useAuth(): AuthState {
  return useContext(AuthContext)
}

/** 로그인한 뒤의 화면에서만 쓴다. */
export function useSignedInUser() {
  const s = useAuth()
  if (s.status !== 'signedIn') throw new Error('로그인한 상태에서만 쓸 수 있습니다.')
  return s
}
