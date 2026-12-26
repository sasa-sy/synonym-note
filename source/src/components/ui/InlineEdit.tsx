import { useRef, useState } from 'react'

/** 누르면 그 자리에서 고치는 글. Enter나 바깥을 누르면 저장, Esc는 취소. 비우면 바꾸지 않는다. */
export function InlineEdit({
  value,
  onSave,
  label,
  className,
  startEditing = false,
  onEnd,
}: {
  value: string
  onSave: (v: string) => void
  label: string
  className: string
  startEditing?: boolean
  onEnd?: () => void
}) {
  const [editing, setEditing] = useState(startEditing)
  const cancelled = useRef(false)
  if (!editing)
    return (
      <button
        type="button"
        className={'inline-edit ' + className}
        title="눌러서 고치기"
        aria-label={`${label} 고치기: ${value}`}
        onClick={() => {
          cancelled.current = false
          setEditing(true)
        }}
      >
        {value}
      </button>
    )
  return (
    <input
      className={'inline-edit is-editing ' + className}
      defaultValue={value}
      aria-label={label}
      autoFocus
      size={Math.max(8, value.length * 2)}
      onFocus={(e) => e.currentTarget.select()}
      onBlur={(e) => {
        const v = e.currentTarget.value.trim()
        if (!cancelled.current && v && v !== value) onSave(v)
        setEditing(false)
        onEnd?.()
      }}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return
        if (e.key === 'Escape') {
          e.stopPropagation()
          cancelled.current = true
        }
        if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur()
      }}
    />
  )
}
