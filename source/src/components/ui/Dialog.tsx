import { useEffect, type ReactNode } from 'react'
import { Icon } from '../Icon'

/** 화면 가운데에 뜨는 대화상자. Esc나 바깥을 누르면 닫힌다. */
export function Dialog({
  title,
  onClose,
  children,
  footer,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      // 아래에 열린 상세 패널까지 닫히지 않게 한다.
      e.preventDefault()
      onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="dialog__backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" data-surface="dialog" role="dialog" aria-modal="true" aria-label={title}>
        <header className="dialog__header">
          <h2 className="dialog__title">{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="닫기" title="닫기 (Esc)">
            <Icon name="close" />
          </button>
        </header>
        <div className="dialog__body">{children}</div>
        {footer && <footer className="dialog__footer">{footer}</footer>}
      </div>
    </div>
  )
}
