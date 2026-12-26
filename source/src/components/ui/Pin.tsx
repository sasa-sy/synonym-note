import { useLayoutEffect, useRef, type ReactNode } from 'react'
import './pin.css'
import { pinnedHeight } from './pinnedHeight'

/** 고정한 부분이 본문 높이에서 차지할 수 있는 최대 비율. 넘으면 위쪽(제목)부터 흘려보낸다. */
const MAX_SHARE = 0.6
const MAX_SHARE_PHONE = 0.42

/**
 * 스크롤해도 화면 위에 남는 부분(제목과 입력칸 등). 한 화면에 하나만 둔다.
 * 고정된 높이를 본문의 --pin-height에 적어, 그 아래에 이어 붙는 것(.pin-sub)과 옆 목차가 자리를 맞춘다.
 */
export function Pin({ flow = false, children }: { /** 자식의 여백으로 간격을 두는 화면 */ flow?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    const scroller = el?.closest<HTMLElement>('.shell__main')
    if (!el || !scroller) return
    let top = 0
    let frame = 0
    const mark = () => {
      frame = 0
      // 본문 위쪽에 여백이 있는 테마(Liquid Glass)에서는 여백 바로 아래에 붙는다.
      const start = scroller.getBoundingClientRect().top + parseFloat(getComputedStyle(scroller).paddingTop)
      const scrolled = scroller.scrollTop > 0
      el.toggleAttribute('data-stuck', scrolled && el.getBoundingClientRect().top <= start + top + 0.5)
      const under = start + pinnedHeight(scroller) + 0.5
      for (const sub of scroller.querySelectorAll<HTMLElement>('.pin-sub')) {
        const box = sub.getBoundingClientRect()
        sub.toggleAttribute('data-stuck', scrolled && box.height > 0 && box.top <= under && box.bottom > start)
      }
    }
    const measure = () => {
      const height = el.offsetHeight
      const limit = scroller.clientHeight * (window.innerWidth < 768 ? MAX_SHARE_PHONE : MAX_SHARE)
      const starts = [...el.children]
        .filter((c): c is HTMLElement => c instanceof HTMLElement && c.offsetHeight > 0)
        .map((c, i) => (i ? c.offsetTop - parseFloat(getComputedStyle(el).paddingTop) : 0))
      // 마지막 것까지 넘치면 고정하지 않는다.
      top = -(starts.find((y) => height - y <= limit) ?? height)
      el.style.top = `${top}px`
      scroller.style.setProperty('--pin-height', `${height + top}px`)
      mark()
    }
    const onScroll = () => {
      frame ||= requestAnimationFrame(mark)
    }
    const sizes = new ResizeObserver(measure)
    sizes.observe(el)
    sizes.observe(scroller)
    scroller.addEventListener('scroll', onScroll, { passive: true })
    measure()
    return () => {
      sizes.disconnect()
      scroller.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
      scroller.style.removeProperty('--pin-height')
    }
  }, [])
  return (
    <div ref={ref} className={'pin' + (flow ? ' pin--flow' : '')}>
      {children}
    </div>
  )
}
