import { useRef, useState } from 'react'
import { Field } from '../../components/ui/SidePanel'
import type { PhraseDraft } from '../../data/synonyms'
import type { Phrase, PhraseCategory } from '../../data/types'

const keyOf = (catId: string | null, subId: string | null) => (catId ? `${catId}>${subId ?? ''}` : '')

/** 분류 고르기. 값은 '분류>소분류'이고 비어 있으면 미분류다. */
export function CategorySelect({
  cats,
  catId,
  subId,
  first,
  label,
  onChange,
}: {
  cats: PhraseCategory[]
  catId: string | null
  subId: string | null
  /** 맨 앞의 고를 것 [값, 이름] */
  first: [string, string][]
  label: string
  onChange: (catId: string | null, subId: string | null) => void
}) {
  const known = cats.find((c) => c.id === catId)
  const value = known ? keyOf(known.id, known.subs.some((s) => s.id === subId) ? subId : null) : first.some(([v]) => v === catId) ? catId! : ''
  return (
    <select
      className="field"
      aria-label={label}
      value={value}
      onChange={(e) => {
        const [c, s] = e.target.value.split('>')
        onChange(c || null, s || null)
      }}
    >
      {first.map(([v, name]) => (
        <option key={v} value={v}>
          {name}
        </option>
      ))}
      {cats.flatMap((c) => [
        <option key={c.id} value={keyOf(c.id, null)}>
          {c.name}
        </option>,
        ...c.subs.map((x) => (
          <option key={x.id} value={keyOf(c.id, x.id)}>
            {c.name} › {x.name}
          </option>
        )),
      ])}
    </select>
  )
}

export function PhraseForm({
  phrase,
  start,
  cats,
  onSave,
  onCancel,
  onTrash,
}: {
  /** 없으면 새 표현 */
  phrase: Phrase | null
  /** 새 표현의 처음 분류 */
  start?: { catId: string | null; subId: string | null }
  cats: PhraseCategory[]
  onSave: (d: PhraseDraft) => void
  onCancel: () => void
  onTrash?: () => void
}) {
  const [text, setText] = useState(phrase?.text ?? '')
  const [alts, setAlts] = useState(phrase?.alts.join('\n') ?? '')
  const [place, setPlace] = useState({ catId: phrase ? phrase.catId : (start?.catId ?? null), subId: phrase ? phrase.subId : (start?.subId ?? null) })
  const [when, setWhen] = useState(phrase?.when ?? '')
  const [memo, setMemo] = useState(phrase?.memo ?? '')
  const area = useRef<HTMLTextAreaElement>(null)

  /** 커서 자리에 인물 자리를 넣는다. */
  const putSlot = () => {
    const el = area.current
    const at = el?.selectionStart ?? text.length
    const end = el?.selectionEnd ?? at
    setText(text.slice(0, at) + '[ ]' + text.slice(end))
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(at + 3, at + 3)
    })
  }

  return (
    <form
      className="phrase-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim()) onSave({ text, alts: alts.split('\n'), ...place, when, memo })
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) {
          e.preventDefault()
          e.currentTarget.requestSubmit()
        }
      }}
    >
      <Field label="표현">
        <textarea
          ref={area}
          className="field phrase-form__text"
          rows={2}
          aria-label="표현"
          placeholder="[ ]이/가 끼어들었다."
          autoFocus={!phrase}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="button" className="button button--small phrase-form__slot" onClick={putSlot}>
          인물 자리 <span className="phrase-slot">[ ]</span> 넣기
        </button>
      </Field>
      <Field label="유의 표현 (한 줄에 하나씩)">
        <textarea className="field" rows={4} aria-label="유의 표현" value={alts} onChange={(e) => setAlts(e.target.value)} />
      </Field>
      <Field label="분류">
        <CategorySelect cats={cats} {...place} first={[['', '미분류']]} label="분류" onChange={(catId, subId) => setPlace({ catId, subId })} />
      </Field>
      <Field label="쓰는 자리">
        <input className="field" aria-label="쓰는 자리" value={when} onChange={(e) => setWhen(e.target.value)} />
      </Field>
      <Field label="출처와 메모">
        <textarea className="field" rows={2} aria-label="출처와 메모" value={memo} onChange={(e) => setMemo(e.target.value)} />
      </Field>
      <div className="phrase-form__foot">
        {onTrash && (
          <button type="button" className="button button--danger" onClick={onTrash}>
            삭제
          </button>
        )}
        <span className="phrase-gap" />
        <button type="button" className="button" onClick={onCancel}>
          취소
        </button>
        <button type="submit" className="button button--primary" disabled={!text.trim()} title="저장 (Ctrl+Enter)">
          저장
        </button>
      </div>
    </form>
  )
}
