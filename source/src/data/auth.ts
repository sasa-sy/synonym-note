import { FirebaseError } from 'firebase/app'
import { signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { getFirebaseAuth } from './firebase'

/**
 * 로그인: 계정명 + 비밀번호. 내부적으로 `{계정명}@plotter.local` 이메일로 Firebase 인증을 쓴다.
 * 가입 화면은 없다. 계정은 소유자가 Firebase 콘솔에서 만든다.
 */
const ACCOUNT_DOMAIN = 'plotter.local'

export function accountToEmail(account: string): string {
  const a = account.trim().toLowerCase()
  return a.includes('@') ? a : `${a}@${ACCOUNT_DOMAIN}`
}

export function emailToAccount(email: string | null): string {
  if (!email) return ''
  return email.endsWith(`@${ACCOUNT_DOMAIN}`) ? email.slice(0, -(ACCOUNT_DOMAIN.length + 1)) : email
}

const ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': '계정명 또는 비밀번호가 맞지 않습니다.',
  'auth/invalid-login-credentials': '계정명 또는 비밀번호가 맞지 않습니다.',
  'auth/wrong-password': '계정명 또는 비밀번호가 맞지 않습니다.',
  'auth/user-not-found': '계정명 또는 비밀번호가 맞지 않습니다.',
  'auth/invalid-email': '계정명 형식이 올바르지 않습니다.',
  'auth/user-disabled': '사용이 중지된 계정입니다.',
  'auth/too-many-requests': '로그인 시도가 너무 많습니다. 잠시 뒤에 다시 시도해 주세요.',
  'auth/network-request-failed': '인터넷에 연결되어 있지 않습니다. 처음 로그인할 때는 연결이 필요합니다.',
  'auth/operation-not-allowed': 'Firebase 콘솔에서 이메일/비밀번호 로그인이 꺼져 있습니다.',
  'auth/invalid-api-key': 'Firebase 설정값(apiKey)이 올바르지 않습니다.',
}

export async function signIn(account: string, password: string): Promise<void> {
  try {
    await signInWithEmailAndPassword(getFirebaseAuth(), accountToEmail(account), password)
  } catch (err) {
    const code = err instanceof FirebaseError ? err.code : ''
    throw new Error(ERROR_MESSAGES[code] ?? `로그인하지 못했습니다. (${code || '알 수 없는 오류'})`, { cause: err })
  }
}

export function signOutUser(): Promise<void> {
  return signOut(getFirebaseAuth())
}
