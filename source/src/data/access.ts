import { FirebaseError } from 'firebase/app'
import type { User } from 'firebase/auth'
import { doc, getDocFromServer } from 'firebase/firestore'
import { getDb } from './firebase'

/** 서버가 이 계정을 거절하는지. 거절이라고 분명히 답했을 때만 true이고, 끊겼거나 다른 오류면 false다. */
export async function isDenied(uid: string, user: User): Promise<boolean> {
  const refused = async () => {
    try {
      await getDocFromServer(doc(getDb(), 'users', uid, 'settings', 'sync'))
      return false
    } catch (err) {
      return err instanceof FirebaseError && err.code === 'permission-denied'
    }
  }
  if (!(await refused())) return false
  // 로그인 정보가 오래되어 거절됐을 수 있으므로 새로 받아 한 번 더 확인한다.
  try {
    await user.getIdToken(true)
  } catch {
    return false
  }
  return refused()
}
