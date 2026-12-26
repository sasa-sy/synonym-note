import { useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '../../components/Icon'
import { Pin } from '../../components/ui/Pin'
import { SidePanel } from '../../components/ui/SidePanel'
import { useSignedInUser } from '../../data/authContext'
import {
  addPhrase,
  findPhrases,
  inPick,
  phraseCategories,
  phraseText,
  placeOf,
  restorePhrase,
  savePhrase,
  seedPhrases,
  starPhrase,
  trashPhrase,
  usePhraseName,
  usePhrases,
  type PhrasePick,
} from '../../data/synonyms'
import { useSyncSettings } from '../../data/syncSettings'
import type { Phrase } from '../../data/types'
import { CategoryDialog } from './CategoryDialog'
import { HeaderTool } from './HeaderTool'
import { PhraseForm } from './PhraseForm'
import { HoldButton, NoticeBar, PhraseText } from './PhraseText'
import { useNotice } from './useNotice'
import './synonyms.css'

/** 이보다 넓으면 분류 | 목록 | 상세의 세 칸, 좁으면 목록만 두고 누르면 고치는 창이 뜬다. */
const WIDE = 800

/** 유의어 노트 (/synonyms) */
export function SynonymsPage() {
  const { uid } = useSignedInUser()
  const settings = useSyncSettings()
  const { items, loading } = usePhrases(uid)
  const cats = phraseCategories(settings)
  const [name, setName] = usePhraseName()
  const { notice, say, copy, clear } = useNotice()
  const [query, setQuery] = useState('')
  const [pick, setPick] = useState<PhrasePick>({ catId: null })
  const [starred, setStarred] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [editing, setEditing] = useState<'new' | 'edit' | null>(null)
  const [managing, setManaging] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const [wide, setWide] = useState(false)

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => setWide(el.clientWidth >= WIDE)
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const pool = findPhrases(items, query, cats).filter((p) => !starred || p.starred)
  const list = pool.filter((p) => inPick(p, pick, cats))
  const count = (at: PhrasePick) => pool.filter((p) => inPick(p, at, cats)).length
  const loose = items.some((p) => !placeOf(p, cats).cat)
  const opened = items.find((p) => p.id === openId) ?? null
  const shown = opened ?? (wide ? (list[0] ?? null) : null)
  const copyIt = (text: string) => void copy(phraseText(text, name))
  const metaOf = (p: Phrase) => {
    const at = placeOf(p, cats)
    return [at.sub?.name ?? at.cat?.name ?? '미분류', p.when].filter(Boolean).join(' · ')
  }

  const close = () => {
    setEditing(null)
    if (!wide) setOpenId(null)
  }
  const remove = (p: Phrase) => {
    trashPhrase(uid, p.id)
    close()
    setOpenId(null)
    say({ text: '휴지통으로 옮겼습니다.', undo: () => restorePhrase(uid, p.id) })
  }
  const start = pick.catId && pick.catId !== 'none' ? { catId: pick.catId, subId: pick.subId ?? null } : { catId: null, subId: null }
  const form = (p: Phrase | null) => (
    <PhraseForm
      key={p?.id ?? 'new'}
      phrase={p}
      start={start}
      cats={cats}
      onCancel={close}
      onTrash={p ? () => remove(p) : undefined}
      onSave={(d) => {
        if (p) savePhrase(uid, p.id, d)
        else {
          const id = addPhrase(uid, d)
          // 거르던 것 때문에 방금 적은 표현이 안 보이면 푼다.
          setQuery('')
          setStarred(false)
          if (pick.catId && (pick.catId !== (d.catId ?? 'none') || (pick.subId && pick.subId !== d.subId))) setPick({ catId: null })
          if (wide) setOpenId(id)
        }
        close()
        say({ text: '저장했습니다.' })
      }}
    />
  )

  const tabs: [string | null, string][] = [[null, '전체'], ...cats.map((c): [string, string] => [c.id, c.name]), ...(loose ? [['none', '미분류'] as [string, string]] : [])]
  const subs = cats.find((c) => c.id === pick.catId)?.subs ?? []

  return (
    <div className={'page synonyms' + (wide ? ' is-wide' : '')} ref={box}>
      <Pin flow>
        <header className="page__header">
          <Icon name="synonym" size="l" />
          <h1 className="page__title">유의어 노트</h1>
          <span className="phrase-gap" />
          <HeaderTool />
          <button type="button" className="button" aria-label="분류 관리" onClick={() => setManaging(true)}>
            <span>
              분류<span className="synonyms__word"> 관리</span>
            </span>
          </button>
          <button type="button" className="button button--primary" aria-label="표현 추가" onClick={() => setEditing('new')} data-shortcut-new="">
            <Icon name="add" size="s" /> <span><span className="synonyms__word">표현 </span>추가</span>
          </button>
        </header>
        <div className="synonyms__bar">
          <input
            type="search"
            className="field synonyms__search"
            placeholder="표현 찾기"
            aria-label="표현 찾기"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            data-shortcut-search=""
          />
          <label className="synonyms__name">
            <span>
              <span className="phrase-slot">[ ]</span>에 넣을 이름
            </span>
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <button type="button" className={'filter-chip' + (starred ? ' is-selected' : '')} aria-pressed={starred} onClick={() => setStarred(!starred)}>
            <Icon name="star" size="s" /> 즐겨찾기
          </button>
        </div>
        {!wide && (
          <>
            <div className="synonyms__chips" role="group" aria-label="분류">
              {tabs.map(([id, label]) => (
                <button key={id ?? 'all'} type="button" className={'filter-chip' + (pick.catId === id ? ' is-selected' : '')} aria-pressed={pick.catId === id} onClick={() => setPick({ catId: id })}>
                  {label}
                </button>
              ))}
            </div>
            {subs.length > 0 && (
              <div className="synonyms__chips" role="group" aria-label="소분류">
                {subs.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={'filter-chip' + (pick.subId === s.id ? ' is-selected' : '')}
                    aria-pressed={pick.subId === s.id}
                    onClick={() => setPick({ catId: pick.catId, subId: pick.subId === s.id ? null : s.id })}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </Pin>

      {!loading && !settings?.phrasesSeeded && (
        <div className="synonyms__seed">
          <span>대사 앞뒤의 지문에 쓰는 표현 53개를 넣고 시작할 수 있습니다.</span>
          <button type="button" className="button" onClick={() => seedPhrases(uid)}>
            처음 표현 넣기
          </button>
        </div>
      )}

      <div className="synonyms__body">
        {wide && (
          <nav className="synonyms__cats" aria-label="분류">
            {tabs.map(([id, label]) => (
              <div key={id ?? 'all'}>
                <button type="button" className={'synonyms__cat' + (pick.catId === id && !pick.subId ? ' is-selected' : '')} aria-pressed={pick.catId === id} onClick={() => setPick({ catId: id })}>
                  <span>{label}</span>
                  <span className="faint small">{count({ catId: id })}</span>
                </button>
                {id === pick.catId &&
                  subs.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={'synonyms__cat is-sub' + (pick.subId === s.id ? ' is-selected' : '')}
                      aria-pressed={pick.subId === s.id}
                      onClick={() => setPick({ catId: id, subId: s.id })}
                    >
                      <span>{s.name}</span>
                      <span className="faint small">{count({ catId: id, subId: s.id })}</span>
                    </button>
                  ))}
              </div>
            ))}
          </nav>
        )}

        <div className="synonyms__main">
          {loading ? (
            <p className="faint small">불러오는 중…</p>
          ) : !list.length ? (
            <p className="faint synonyms__none">{items.length && (query || starred) ? '맞는 표현이 없습니다.' : '아직 적은 표현이 없습니다.'}</p>
          ) : (
            <>
              {!wide && <p className="faint small synonyms__hint">누르면 고치고, 꾹 누르면 복사합니다.</p>}
              <ul className="synonyms__list">
                {list.map((p) =>
                  wide ? (
                    <li key={p.id} className={'synonyms__row' + (p.id === shown?.id ? ' is-selected' : '')}>
                      <button
                        type="button"
                        className="synonyms__open"
                        aria-current={p.id === shown?.id}
                        onClick={() => {
                          setOpenId(p.id)
                          setEditing(null)
                        }}
                      >
                        <span className="synonyms__text">
                          <PhraseText text={p.text} name={name} />
                        </span>
                        {p.alts.length > 0 && <span className="muted small">{p.alts.map((a) => phraseText(a, name)).join(' / ')}</span>}
                      </button>
                      <button type="button" className="icon-button" aria-label={`복사: ${phraseText(p.text, name)}`} title="복사" onClick={() => copyIt(p.text)}>
                        <Icon name="copy" size="s" />
                      </button>
                    </li>
                  ) : (
                    <li key={p.id} className="synonyms__card">
                      {[p.text, ...p.alts].map((t, i) => (
                        <HoldButton
                          key={i}
                          className={i ? 'synonyms__alt' : 'synonyms__text'}
                          onTap={() => {
                            setOpenId(p.id)
                            setEditing('edit')
                          }}
                          onHold={() => copyIt(t)}
                          onReady={(on) => say(on ? { text: '손을 떼면 복사됩니다.' } : null, false)}
                        >
                          <PhraseText text={t} name={name} />
                        </HoldButton>
                      ))}
                      <span className="faint small synonyms__meta">{metaOf(p)}</span>
                    </li>
                  ),
                )}
              </ul>
            </>
          )}
        </div>

        {wide && (editing === 'new' || shown) && (
          <aside className="synonyms__detail" aria-label={editing === 'new' ? '새 표현' : '표현'}>
            {editing === 'new' ? (
              form(null)
            ) : shown && editing === 'edit' ? (
              form(shown)
            ) : shown ? (
              <Detail phrase={shown} name={name} place={placeName(shown)} onCopy={copyIt} onEdit={() => { setOpenId(shown.id); setEditing('edit') }} onStar={() => starPhrase(uid, shown)} onTrash={() => remove(shown)} />
            ) : null}
          </aside>
        )}
      </div>

      {!wide && editing && (editing === 'new' || opened) && (
        <SidePanel title={editing === 'new' ? '새 표현' : '표현 고치기'} onClose={close}>
          {editing === 'edit' && opened && (
            <div className="phrase-actions">
              <button type="button" className="button" onClick={() => copyIt(opened.text)}>
                <Icon name="copy" size="s" /> 표현 복사
              </button>
              <button type="button" className="button" aria-pressed={opened.starred} onClick={() => starPhrase(uid, opened)}>
                <Icon name="star" size="s" /> {opened.starred ? '즐겨찾기 빼기' : '즐겨찾기'}
              </button>
            </div>
          )}
          {form(editing === 'new' ? null : opened)}
        </SidePanel>
      )}
      {managing && <CategoryDialog uid={uid} cats={cats} phrases={items} onClose={() => setManaging(false)} />}
      <NoticeBar notice={notice} onClear={clear} />
    </div>
  )

  function placeName(p: Phrase) {
    const at = placeOf(p, cats)
    return at.cat ? [at.cat.name, at.sub?.name].filter(Boolean).join(' › ') : '미분류'
  }
}

function Detail({
  phrase,
  name,
  place,
  onCopy,
  onEdit,
  onStar,
  onTrash,
}: {
  phrase: Phrase
  name: string
  place: string
  onCopy: (text: string) => void
  onEdit: () => void
  onStar: () => void
  onTrash: () => void
}) {
  return (
    <>
      <header className="synonyms__detail-head">
        <span className="faint small">{place}</span>
        <span className="phrase-gap" />
        <button type="button" className={'icon-button' + (phrase.starred ? ' is-starred' : '')} aria-pressed={phrase.starred} aria-label="즐겨찾기" title="즐겨찾기" onClick={onStar}>
          <Icon name="star" size="s" />
        </button>
        <button type="button" className="icon-button" aria-label="고치기" title="고치기" onClick={onEdit}>
          <Icon name="edit" size="s" />
        </button>
        <button type="button" className="icon-button" aria-label="삭제" title="삭제" onClick={onTrash}>
          <Icon name="trash" size="s" />
        </button>
      </header>
      <h2 className="synonyms__big">
        <PhraseText text={phrase.text} name={name} />
      </h2>
      <button type="button" className="button button--primary synonyms__copy" onClick={() => onCopy(phrase.text)}>
        <Icon name="copy" size="s" /> 복사
      </button>
      {phrase.alts.length > 0 && (
        <>
          <h3>유의 표현</h3>
          <ul className="synonyms__alts">
            {phrase.alts.map((a, i) => (
              <li key={i}>
                <button type="button" onClick={() => onCopy(a)} title="복사">
                  <span>
                    <PhraseText text={a} name={name} />
                  </span>
                  <Icon name="copy" size="s" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {phrase.when && (
        <>
          <h3>쓰는 자리</h3>
          <p>{phrase.when}</p>
        </>
      )}
      {phrase.memo && (
        <>
          <h3>출처와 메모</h3>
          <p>{phrase.memo}</p>
        </>
      )}
    </>
  )
}
