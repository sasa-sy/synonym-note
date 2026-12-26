import { useEffect, useRef, type ReactNode } from 'react'
import { isTouch } from '../../app/platform'
import { phraseParts } from '../../data/synonyms'
import './synonyms.css'
import type { Notice } from './useNotice'

/** 표현. 인물 자리는 옅은 바탕으로 보인다. */
export function PhraseText({ text, name }: { text: string; name: string }) {
  return (
    <>
      {phraseParts(text, name).map((p, i) =>
        p.slot ? (
          <span key={i} className="phrase-slot">
            {p.text}
          </span>
        ) : (
          p.text
        ),
      )}
    </>
  )
}

const HOLD = 450
const SLIP = 10

/** 누르면 onTap, 꾹 눌렀다 떼면 onHold. 누른 채 움직이면(스크롤) 아무것도 하지 않는다. */
export function HoldButton({
  className,
  title,
  onTap,
  onHold,
  onReady,
  children,
}: {
  className: string
  title?: string
  onTap: () => void
  onHold: () => void
  /** 꾹 누르는 시간이 찼을 때(true)와 그만뒀을 때(false) */
  onReady: (ready: boolean) => void
  children: ReactNode
}) {
  const press = useRef({ timer: 0, ready: false, held: false, x: 0, y: 0 })
  useEffect(() => {
    const p = press.current
    return () => window.clearTimeout(p.timer)
  }, [])
  const stop = () => {
    const p = press.current
    window.clearTimeout(p.timer)
    if (p.ready) onReady(false)
    p.ready = false
  }
  return (
    <button
      type="button"
      className={'phrase-hold ' + className}
      title={title}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        const p = press.current
        stop()
        p.held = false
        p.x = e.clientX
        p.y = e.clientY
        p.timer = window.setTimeout(() => {
          p.ready = p.held = true
          onReady(true)
        }, HOLD)
      }}
      onPointerMove={(e) => {
        const p = press.current
        if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > SLIP) stop()
      }}
      // 클립보드는 손을 떼는 순간에만 쓸 수 있는 브라우저가 있다(iPhone Safari).
      onPointerUp={() => {
        const go = press.current.ready
        stop()
        if (go) onHold()
      }}
      onPointerCancel={stop}
      onPointerLeave={stop}
      // 휴대폰에서 꾹 누르면 뜨는 메뉴를 막는다. 마우스의 우클릭은 그대로 둔다.
      onContextMenu={(e) => isTouch() && e.preventDefault()}
      onClick={() => {
        if (press.current.held) press.current.held = false
        else onTap()
      }}
    >
      {children}
    </button>
  )
}

export function NoticeBar({ notice, onClear }: { notice: Notice | null; onClear: () => void }) {
  return (
    <div className="phrase-notice" role="status">
      {notice && (
        <div className="phrase-notice__box">
          <span>{notice.text}</span>
          {notice.undo && (
            <button
              type="button"
              onClick={() => {
                notice.undo?.()
                onClear()
              }}
            >
              되돌리기
            </button>
          )}
        </div>
      )}
    </div>
  )
}
