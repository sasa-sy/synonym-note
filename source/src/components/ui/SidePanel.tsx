import { useEffect, type ReactNode } from 'react'
import { Icon } from '../Icon'

/** 상세 편집 패널. 데스크톱은 오른쪽에서, 좁은 화면은 아래에서 열린다. Esc로 닫힌다. */
export function SidePanel({
  title,
  wide = false,
  onClose,
  children,
}: {
  title: string
  wide?: boolean
  onClose: () => void
  children: ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // 위에 대화상자가 떠 있으면 그것만 닫힌다.
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('.dialog__backdrop')) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <>
      <div className="side-panel__backdrop" onClick={onClose} />
      <aside className={'side-panel' + (wide ? ' side-panel--wide' : '')} data-surface="sheet" role="dialog" aria-label={title}>
        <header className="side-panel__header">
          <h2 className="side-panel__title">{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="닫기" title="닫기 (Esc)">
            <Icon name="close" />
          </button>
        </header>
        <div className="side-panel__body">{children}</div>
      </aside>
    </>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="panel-field">
      <div className="panel-field__label">{label}</div>
      {children}
    </div>
  )
}
