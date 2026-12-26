import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { Dialog } from '../../components/ui/Dialog'
import { InlineEdit } from '../../components/ui/InlineEdit'
import { newId } from '../../data/plotTemplates'
import { placeOf, savePhraseCategories } from '../../data/synonyms'
import type { Phrase, PhraseCategory } from '../../data/types'

/** 분류 관리. 분류를 지워도 표현은 그대로 두고 미분류로 보인다. */
export function CategoryDialog({ uid, cats, phrases, onClose }: { uid: string; cats: PhraseCategory[]; phrases: Phrase[]; onClose: () => void }) {
  const [fold, setFold] = useState<string | null>(null)
  const save = (next: PhraseCategory[]) => savePhraseCategories(uid, next)
  const change = (id: string, patch: Partial<PhraseCategory>) => save(cats.map((c) => (c.id === id ? { ...c, ...patch } : c)))
  const countCat = (id: string) => phrases.filter((p) => placeOf(p, cats).cat?.id === id).length
  const countSub = (id: string) => phrases.filter((p) => placeOf(p, cats).sub?.id === id).length
  const swap = <T,>(list: T[], i: number, by: number) => {
    const next = [...list]
    ;[next[i], next[i + by]] = [next[i + by], next[i]]
    return next
  }
  const moves = <T,>(list: T[], i: number, name: string, put: (next: T[]) => void) => (
    <>
      <button type="button" className="icon-button" disabled={i === 0} aria-label={`${name} 위로`} title="위로" onClick={() => put(swap(list, i, -1))}>
        <Icon name="chevronUp" size="s" />
      </button>
      <button type="button" className="icon-button" disabled={i === list.length - 1} aria-label={`${name} 아래로`} title="아래로" onClick={() => put(swap(list, i, 1))}>
        <Icon name="chevronDown" size="s" />
      </button>
    </>
  )

  return (
    <Dialog title="분류 관리" onClose={onClose}>
      <ul className="phrase-cats">
        {cats.map((c, i) => {
          const n = countCat(c.id)
          const open = fold === c.id
          return (
            <li key={c.id}>
              <div className="phrase-cats__row">
                <button type="button" className="icon-button" aria-expanded={open} aria-label={`${c.name}의 소분류 ${open ? '접기' : '펼치기'}`} onClick={() => setFold(open ? null : c.id)}>
                  <Icon name={open ? 'chevronDown' : 'chevronRight'} size="s" />
                </button>
                <InlineEdit value={c.name} label="분류 이름" className="phrase-cats__name" onSave={(name) => change(c.id, { name })} />
                <span className="faint small">{n}</span>
                <span className="phrase-gap" />
                {moves(cats, i, c.name, save)}
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`${c.name} 삭제`}
                  title="삭제"
                  onClick={() => {
                    if (n && !window.confirm(`‘${c.name}’에 표현이 ${n}개 있습니다. 분류를 지울까요?\n표현은 지우지 않고 ‘미분류’에 보입니다.`)) return
                    save(cats.filter((x) => x.id !== c.id))
                  }}
                >
                  <Icon name="trash" size="s" />
                </button>
              </div>
              {open && (
                <ul className="phrase-cats__subs">
                  {c.subs.map((s, j) => {
                    const m = countSub(s.id)
                    return (
                      <li key={s.id} className="phrase-cats__row">
                        <InlineEdit
                          value={s.name}
                          label="소분류 이름"
                          className="phrase-cats__name"
                          onSave={(name) => change(c.id, { subs: c.subs.map((x) => (x.id === s.id ? { ...x, name } : x)) })}
                        />
                        <span className="faint small">{m}</span>
                        <span className="phrase-gap" />
                        {moves(c.subs, j, s.name, (subs) => change(c.id, { subs }))}
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`${s.name} 삭제`}
                          title="삭제"
                          onClick={() => {
                            if (m && !window.confirm(`‘${s.name}’에 표현이 ${m}개 있습니다. 소분류를 지울까요?\n표현은 ‘${c.name}’에 남습니다.`)) return
                            change(c.id, { subs: c.subs.filter((x) => x.id !== s.id) })
                          }}
                        >
                          <Icon name="trash" size="s" />
                        </button>
                      </li>
                    )
                  })}
                  <li>
                    <AddName label="새 소분류" onAdd={(name) => change(c.id, { subs: [...c.subs, { id: newId(), name }] })} />
                  </li>
                </ul>
              )}
            </li>
          )
        })}
      </ul>
      <AddName
        label="새 분류"
        onAdd={(name) => {
          const id = newId()
          save([...cats, { id, name, subs: [] }])
          setFold(id)
        }}
      />
    </Dialog>
  )
}

function AddName({ label, onAdd }: { label: string; onAdd: (name: string) => void }) {
  const [name, setName] = useState('')
  return (
    <form
      className="phrase-cats__add"
      onSubmit={(e) => {
        e.preventDefault()
        if (!name.trim()) return
        onAdd(name.trim())
        setName('')
      }}
    >
      <input className="field" aria-label={label} placeholder={label} value={name} onChange={(e) => setName(e.target.value)} />
      <button type="submit" className="button" disabled={!name.trim()}>
        추가
      </button>
    </form>
  )
}
