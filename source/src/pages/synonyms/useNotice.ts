import { useEffect, useRef, useState } from 'react'

export interface Notice {
  text: string
  undo?: () => void
}

const STAY = 1800
const STAY_UNDO = 6000

/** 잠깐 떴다 사라지는 알림과 복사 */
export function useNotice() {
  const [notice, setNotice] = useState<Notice | null>(null)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const say = (next: Notice | null, stay = true) => {
    window.clearTimeout(timer.current)
    setNotice(next)
    if (next && stay) timer.current = window.setTimeout(() => setNotice(null), next.undo ? STAY_UNDO : STAY)
  }
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      say({ text: `복사했습니다: ${text}` })
    } catch {
      say({ text: '복사하지 못했습니다. 글을 직접 골라 복사해 주세요.' })
    }
  }
  return { notice, say, copy, clear: () => say(null) }
}
