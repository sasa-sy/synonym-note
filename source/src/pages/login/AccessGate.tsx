import type { User } from 'firebase/auth'
import { useEffect, useState, type ReactNode } from 'react'
import { isDenied } from '../../data/access'
import { signOutUser } from '../../data/auth'
import { AccountId } from './AccountId'
import './login.css'

/**
 * 로그인은 했지만 Firestore 규칙의 허용 명단에 없는 계정이면 앱 대신 안내를 보인다.
 * 실제로 막는 것은 규칙이고, 이 화면은 이유를 알려 줄 뿐이다. 끊겨 있으면 막지 않는다(오프라인 집필).
 */
export function AccessGate({ uid, user, children }: { uid: string; user: User; children: ReactNode }) {
  const [denied, setDenied] = useState(false)
  useEffect(() => {
    let alive = true
    void isDenied(uid, user).then((d) => alive && setDenied(d))
    return () => {
      alive = false
    }
  }, [uid, user])

  if (!denied) return children
  return (
    <div className="login">
      <div className="login__card" data-surface="dialog">
        <h1 className="login__title">유의어 노트</h1>
        <p className="login__desc">
          허용되지 않은 계정입니다. 아래 계정 ID를 Firebase 보안 규칙의 허용 명단에 더한 뒤 다시 확인하면 열립니다.
        </p>
        <AccountId uid={uid} />
        <button type="button" className="button button--primary login__submit" onClick={() => window.location.reload()}>
          다시 확인
        </button>
        <button type="button" className="button" onClick={() => void signOutUser()}>
          로그아웃
        </button>
      </div>
    </div>
  )
}
