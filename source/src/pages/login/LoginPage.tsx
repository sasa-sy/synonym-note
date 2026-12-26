import { useEffect, useState, useSyncExternalStore, type FormEvent } from 'react'
import { signIn } from '../../data/auth'
import {
  dropPendingGoogle,
  GoogleAuthCancelled,
  onGoogleMessage,
  onPendingGoogle,
  pendingGoogle,
  signInAndLink,
  signInWithGoogle,
  takeGoogleMessage,
} from '../../data/googleAuth'
import { Icon } from '../../components/Icon'
import './login.css'

/**
 * 로그인 화면(플로터의 것을 옮김). 가입 화면은 없다(계정은 Firebase 콘솔에서 만든다).
 * 연동하지 않은 Google 계정으로 들어오면 연동 화면으로 바뀌고, 계정명으로 로그인해야 앱이 열린다.
 */
export function LoginPage() {
  const waiting = useSyncExternalStore(onPendingGoogle, pendingGoogle)
  const [account, setAccount] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  // 리디렉션 로그인에서 돌아온 결과(예: 연결되지 않은 계정)를 보여 준다.
  useEffect(() => {
    const show = () => {
      const m = takeGoogleMessage()
      if (m) setError(m.text)
    }
    show()
    return onGoogleMessage(show)
  }, [])
  const [busy, setBusy] = useState(false)

  async function onGoogle() {
    setBusy(true)
    setError(null)
    try {
      await signInWithGoogle()
      // 연동하지 않은 계정이면 이 화면이 연동 화면으로 바뀐다.
      setPassword('')
      setBusy(false)
    } catch (err) {
      if (!(err instanceof GoogleAuthCancelled)) setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!account.trim() || !password) {
      setError('계정명과 비밀번호를 입력해 주세요.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await (waiting ? signInAndLink(account, password) : signIn(account, password))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  return (
    <div className="login">
      <form className="login__card" data-surface="dialog" onSubmit={onSubmit} noValidate>
        <h1 className="login__title">유의어 노트</h1>
        {waiting ? (
          <>
            <div className="login__who">
              <GoogleMark />
              <span>{waiting.email}</span>
            </div>
            <p className="login__desc">아직 연동하지 않은 Google 계정입니다. 플로터의 계정명으로 로그인하면 연동됩니다.</p>
          </>
        ) : (
          <p className="login__desc">플로터와 같은 계정으로 로그인합니다.</p>
        )}

        <label className="login__field">
          <span>계정명</span>
          <input
            className="field"
            name="username"
            autoComplete="username"
            autoCapitalize="off"
            spellCheck={false}
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            autoFocus
          />
        </label>

        <label className="login__field">
          <span>비밀번호</span>
          <input
            className="field"
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && (
          <p className="login__error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="button button--primary login__submit" disabled={busy}>
          {busy && <Icon name="loading" size="s" className="spin" />}
          {waiting ? (busy ? '확인하는 중…' : '로그인하고 연동') : busy ? '로그인 중…' : '로그인'}
        </button>

        {waiting ? (
          <>
            <button type="button" className="button" onClick={() => void onGoogle()} disabled={busy}>
              다른 Google 계정으로 로그인
            </button>
            <button
              type="button"
              className="button"
              onClick={() => {
                setError(null)
                dropPendingGoogle()
              }}
              disabled={busy}
            >
              로그인 화면으로
            </button>
          </>
        ) : (
          <>
            <div className="login__divider" aria-hidden="true">
              <span>또는</span>
            </div>

            <button type="button" className="button login__google" onClick={() => void onGoogle()} disabled={busy}>
              <GoogleMark />
              Google로 로그인
            </button>
            <p className="login__hint">처음이면 플로터 계정과 연동하는 화면이 나옵니다.</p>
          </>
        )}
      </form>
    </div>
  )
}

/** Google 표준 "G" 로고 (로그인 버튼 표시 지침에 따른 사용) */
function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  )
}

/** 로그인 상태를 확인하는 동안 보이는 화면 */
export function LoadingScreen() {
  return (
    <div className="login">
      <Icon name="loading" size="l" className="spin faint" label="불러오는 중" />
    </div>
  )
}
