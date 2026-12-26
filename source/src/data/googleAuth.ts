import { FirebaseError } from 'firebase/app'
import {
  deleteUser,
  getAdditionalUserInfo,
  getRedirectResult,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithPopup,
  linkWithRedirect,
  reload,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  unlink,
  type OAuthCredential,
  type User,
  type UserCredential,
} from 'firebase/auth'
import { signIn } from './auth'
import { getFirebaseAuth } from './firebase'

/**
 * Google 로그인 (웹, 팝업. 팝업이 막히면 이 화면에서 Google로 이동했다가 돌아오는 리디렉션 방식). 계정명 로그인 계정에 Google 계정을 "연결"해 같은 uid를 쓴다.
 * 연결되지 않은 Google 계정으로 로그인하면 새 계정이 생기므로, 바로 지우고 로그아웃한 뒤 연동 화면(LinkPage)을 띄운다.
 * Google 확인 결과는 메모리에만 두었다가(pending) 계정명 로그인에 성공하면 그 계정에 붙인다. 새로고침하면 사라진다.
 * 데스크톱(Tauri)에서는 웹뷰 안 Google 로그인이 막히므로 데스크톱 단계에서 따로 처리한다.
 */
const GOOGLE = 'google.com'

function provider() {
  const p = new GoogleAuthProvider()
  p.setCustomParameters({ prompt: 'select_account' })
  return p
}

const MESSAGES: Record<string, string> = {
  'auth/popup-blocked': '팝업이 차단되었습니다. 브라우저에서 이 사이트의 팝업을 허용해 주세요.',
  'auth/operation-not-allowed': 'Firebase 콘솔에서 Google 로그인이 꺼져 있습니다.',
  'auth/unauthorized-domain': '이 주소는 Firebase 승인된 도메인에 없습니다. 콘솔에서 도메인을 추가해 주세요.',
  'auth/credential-already-in-use': '이 Google 계정은 이미 다른 계정에 연동되어 있습니다.',
  'auth/provider-already-linked': '이미 Google 계정이 연동되어 있습니다.',
  'auth/network-request-failed': '인터넷에 연결되어 있지 않습니다.',
  'auth/too-many-requests': '시도가 너무 많습니다. 잠시 뒤에 다시 시도해 주세요.',
  'auth/requires-recent-login': '보안을 위해 로그아웃 후 다시 로그인한 뒤 시도해 주세요.',
}

/** 사용자가 팝업을 닫은 경우: 오류로 보지 않는다 */
const CANCELLED = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'])

export class GoogleAuthCancelled extends Error {}

function toError(err: unknown, fallback: string): Error {
  const code = err instanceof FirebaseError ? err.code : ''
  if (CANCELLED.has(code)) return new GoogleAuthCancelled('취소됨')
  return new Error(MESSAGES[code] ?? `${fallback} (${code || '알 수 없는 오류'})`, { cause: err })
}

// ---------- 리디렉션 방식 (팝업이 막혔을 때) ----------
// 페이지를 떠났다 돌아오므로, 무엇을 하던 중이었는지 sessionStorage에 남겨 둔다.
const REDIRECT_KEY = 'plotter.googleRedirect'
type RedirectKind = 'signin' | 'link'

function pendingRedirect(): RedirectKind | null {
  try {
    const v = sessionStorage.getItem(REDIRECT_KEY)
    return v === 'signin' || v === 'link' ? v : null
  } catch {
    return null
  }
}

function isPopupBlocked(err: unknown): boolean {
  return err instanceof FirebaseError && err.code === 'auth/popup-blocked'
}

const NOT_LINKED =
  'Plotter 계정과 연동하지 않은 Google 계정입니다. 먼저 계정명으로 로그인한 뒤, 시스템 설정 → 계정과 앱에서 Google 계정을 연동해 주세요.'

// ---------- 연동을 기다리는 Google 계정 ----------
export interface PendingGoogle {
  email: string
  credential: OAuthCredential
}
let pending: PendingGoogle | null = null
const pendingListeners = new Set<() => void>()

function setPending(p: PendingGoogle | null) {
  pending = p
  pendingListeners.forEach((cb) => cb())
}

export function pendingGoogle(): PendingGoogle | null {
  return pending
}

export function onPendingGoogle(cb: () => void): () => void {
  pendingListeners.add(cb)
  return () => pendingListeners.delete(cb)
}

/** 연동하지 않고 로그인 화면으로 돌아간다. */
export function dropPendingGoogle() {
  setPending(null)
}

/** 방금 생긴 새 계정을 지우고, 연동 화면에서 쓸 Google 확인 결과만 남긴다. */
async function holdUnlinked(result: UserCredential): Promise<void> {
  const credential = GoogleAuthProvider.credentialFromResult(result)
  const email = result.user.email ?? '(이메일 없음)'
  try {
    await deleteUser(result.user)
  } finally {
    await signOut(getFirebaseAuth())
  }
  if (!credential) throw new Error(NOT_LINKED)
  setPending({ email, credential })
}

const LINK_MESSAGES: Record<string, string> = {
  'auth/provider-already-linked':
    '이 Plotter 계정에는 이미 다른 Google 계정이 연동되어 있습니다. 그 Google 계정으로 로그인하거나, 계정명으로 로그인해 시스템 설정에서 연동을 해제해 주세요.',
  'auth/invalid-credential': 'Google 확인 시간이 지났습니다. Google 로그인을 다시 해 주세요.',
}

/** 계정명으로 로그인하고, 기다리던 Google 계정을 그 계정에 연동한다. 연동하지 못하면 로그인도 되돌린다. */
export async function signInAndLink(account: string, password: string): Promise<void> {
  const waiting = pending
  if (!waiting) throw new Error('Google 로그인을 다시 해 주세요.')
  const auth = getFirebaseAuth()
  checking = true
  try {
    await signIn(account, password)
    try {
      await linkWithCredential(auth.currentUser!, waiting.credential)
    } catch (err) {
      await signOut(auth)
      const code = err instanceof FirebaseError ? err.code : ''
      if (LINK_MESSAGES[code]) throw new Error(LINK_MESSAGES[code], { cause: err })
      throw toError(err, 'Google 계정을 연동하지 못했습니다.')
    }
    setPending(null)
  } finally {
    finishCheck()
  }
}

// 리디렉션에서 돌아온 결과를 화면에 알리는 통로
export type GoogleMessage = { kind: 'ok' | 'error'; text: string }
let message: GoogleMessage | null = null
const messageListeners = new Set<() => void>()

function setMessage(m: GoogleMessage) {
  message = m
  messageListeners.forEach((cb) => cb())
}

/** 리디렉션 결과 메시지를 한 번 꺼낸다(꺼내면 지워진다). */
export function takeGoogleMessage(): GoogleMessage | null {
  const m = message
  message = null
  return m
}

export function onGoogleMessage(cb: () => void): () => void {
  messageListeners.add(cb)
  return () => messageListeners.delete(cb)
}

// ---------- 새 계정이 잠깐 로그인된 것처럼 보이지 않게 하는 장치 ----------
// 리디렉션 로그인에서 돌아온 직후에도 확인이 끝날 때까지 앱 화면을 열지 않는다.
let checking = pendingRedirect() === 'signin'
const checkListeners = new Set<() => void>()

/** Google 로그인 직후 "연결된 계정인지" 확인하는 중인지 */
export function isCheckingGoogleSignIn(): boolean {
  return checking
}

export function onGoogleCheckDone(cb: () => void): () => void {
  checkListeners.add(cb)
  return () => checkListeners.delete(cb)
}

function finishCheck() {
  checking = false
  checkListeners.forEach((cb) => cb())
}

/** 리디렉션으로 이동한다. 페이지를 떠나므로 돌아오지 않는다. */
async function goRedirect(kind: RedirectKind, go: () => Promise<void>): Promise<never> {
  try {
    sessionStorage.setItem(REDIRECT_KEY, kind)
  } catch {
    // 저장이 안 되는 환경이면 돌아온 뒤 결과 확인을 건너뛴다.
  }
  await go()
  return new Promise<never>(() => {})
}

/** Google로 로그인. 연동하지 않은 Google 계정이면 연동 화면을 띄운다. 팝업이 막히면 리디렉션으로 넘어간다. */
export async function signInWithGoogle(): Promise<void> {
  const auth = getFirebaseAuth()
  checking = true
  let leaving = false
  try {
    const result = await signInWithPopup(auth, provider())
    if (getAdditionalUserInfo(result)?.isNewUser) await holdUnlinked(result)
    else setPending(null)
  } catch (err) {
    if (isPopupBlocked(err)) {
      leaving = true
      await goRedirect('signin', () => signInWithRedirect(auth, provider()))
    }
    if (err instanceof Error && !(err instanceof FirebaseError)) throw err
    throw toError(err, 'Google로 로그인하지 못했습니다.')
  } finally {
    if (!leaving) finishCheck()
  }
}

/**
 * 리디렉션에서 돌아왔으면 결과를 마무리한다. 앱이 시작될 때 한 번 부른다.
 * - 로그인: 연동하지 않은 Google 계정이면 새 계정을 지우고 로그아웃한 뒤 연동 화면을 띄운다.
 * - 연결: 성공·실패를 설정 화면에 알린다.
 */
export async function completeGoogleRedirect(): Promise<void> {
  const kind = pendingRedirect()
  if (!kind) return
  try {
    sessionStorage.removeItem(REDIRECT_KEY)
  } catch {
    // 무시
  }
  const auth = getFirebaseAuth()
  try {
    const result = await getRedirectResult(auth)
    if (!result) return
    if (kind === 'signin' && getAdditionalUserInfo(result)?.isNewUser) {
      await holdUnlinked(result)
    } else if (kind === 'link') {
      setMessage({ kind: 'ok', text: '연동했습니다. 이제 로그인 화면에서 "Google로 로그인"을 쓸 수 있습니다.' })
    }
  } catch (err) {
    const e = err instanceof Error && !(err instanceof FirebaseError) ? err : toError(err, kind === 'link' ? 'Google 계정을 연동하지 못했습니다.' : 'Google로 로그인하지 못했습니다.')
    if (!(e instanceof GoogleAuthCancelled)) setMessage({ kind: 'error', text: e.message })
  } finally {
    finishCheck()
  }
}

/** 연결된 Google 계정의 이메일 (없으면 null) */
export function linkedGoogleEmail(user: User): string | null {
  const g = user.providerData.find((p) => p.providerId === GOOGLE)
  return g ? (g.email ?? '(이메일 없음)') : null
}

/** 서버에서 계정 정보를 다시 읽고 연결된 Google 이메일을 돌려준다 (다른 기기에서 연결한 경우 대비). */
export async function refreshGoogleLink(user: User): Promise<string | null> {
  await reload(user)
  return linkedGoogleEmail(user)
}

/** 지금 로그인한 계정에 Google 계정을 연결한다. 연결된 이메일을 돌려준다. */
export async function linkGoogle(user: User): Promise<string> {
  try {
    const result = await linkWithPopup(user, provider())
    return linkedGoogleEmail(result.user) ?? '(이메일 없음)'
  } catch (err) {
    if (isPopupBlocked(err)) await goRedirect('link', () => linkWithRedirect(user, provider()))
    throw toError(err, 'Google 계정을 연동하지 못했습니다.')
  }
}

/** Google 계정 연결을 해제한다. 계정명 로그인은 그대로 쓸 수 있다. */
export async function unlinkGoogle(user: User): Promise<void> {
  try {
    await unlink(user, GOOGLE)
  } catch (err) {
    throw toError(err, 'Google 계정 연동을 해제하지 못했습니다.')
  }
}
