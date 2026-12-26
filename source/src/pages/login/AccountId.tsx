import { useState } from 'react'
import { Icon } from '../../components/Icon'

/** 계정 ID(uid)와 복사 단추. Firestore 규칙의 허용 명단에 적는 값이다. */
export function AccountId({ uid }: { uid: string }) {
  const [copied, setCopied] = useState<boolean | null>(null)
  async function copy() {
    try {
      await navigator.clipboard.writeText(uid)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <span className="account-id">
      <code>{uid}</code>
      <button type="button" className="button" onClick={() => void copy()}>
        <Icon name="copy" size="s" />
        {copied === null ? '복사' : copied ? '복사함' : '복사하지 못함'}
      </button>
    </span>
  )
}
