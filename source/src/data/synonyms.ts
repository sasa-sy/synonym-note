import { useSyncExternalStore } from 'react'
import { useCollection } from './hooks'
import { orderAtTop } from './order'
import { paths } from './paths'
import { createDoc, createDocs, patchDoc, restoreMany, trashMany, upsertSingleton } from './repo'
import { searchTerms } from './search'
import { SEED_PHRASES } from './synonymSeed'
import type { DocPatch, Phrase, PhraseCategory, SyncSettings } from './types'

/** 유의어 노트 (모든 작품 공용). 표현 하나가 문서 하나이고, 분류 목록은 settings/sync의 phraseCats에 둔다. */

const cat = (id: string, name: string, subs: [string, string][]): PhraseCategory => ({ id, name, subs: subs.map(([s, n]) => ({ id: `${id}-${s}`, name: n })) })

/** 고치기 전의 분류. id는 저장한 표현이 가리키므로 바꾸지 않는다. */
const DEFAULT_CATEGORIES: PhraseCategory[] = [
  cat('line', '대사 지문', [
    ['base', '기본'],
    ['open', '말문 열기'],
    ['add', '잇기·덧붙이기'],
    ['ask', '묻기·답하기'],
    ['cut', '끼어들기·주의'],
    ['blame', '비난·반박'],
    ['shout', '외침·큰 소리'],
    ['self', '혼잣말·속말'],
    ['hush', '침묵·몸짓'],
    ['toward', '방향·시선'],
    ['heard', '들림'],
    ['link', '장면 연결'],
  ]),
  cat('feel', '감정', [
    ['joy', '기쁨'],
    ['anger', '분노'],
    ['sorrow', '슬픔'],
    ['fear', '두려움'],
    ['surprise', '놀람'],
    ['flutter', '설렘'],
    ['shame', '수치'],
    ['resign', '체념'],
  ]),
  cat('face', '표정·시선', [
    ['eyes', '눈'],
    ['mouth', '입'],
    ['color', '얼굴빛'],
    ['laugh', '웃음'],
    ['cry', '울음'],
  ]),
  cat('move', '동작', [
    ['hand', '손'],
    ['walk', '걸음'],
    ['pose', '자세'],
    ['touch', '접촉'],
    ['fight', '싸움'],
  ]),
  cat('sense', '감각', [
    ['sound', '소리'],
    ['smell', '냄새'],
    ['skin', '촉감'],
    ['taste', '맛'],
    ['light', '빛과 색'],
  ]),
  cat('scene', '풍경', [
    ['weather', '날씨'],
    ['time', '시간대'],
    ['season', '계절'],
    ['indoor', '실내'],
    ['nature', '자연'],
  ]),
  cat('look', '외양', [
    ['body', '체격'],
    ['hair', '머리'],
    ['clothes', '옷차림'],
    ['air', '분위기'],
  ]),
]

export const phraseCategories = (s: SyncSettings | null): PhraseCategory[] => s?.phraseCats ?? DEFAULT_CATEGORIES

export function savePhraseCategories(uid: string, phraseCats: PhraseCategory[]): void {
  upsertSingleton<SyncSettings>(paths.syncSettings(uid), { phraseCats })
}

export function usePhrases(uid: string) {
  const { items, loading } = useCollection<Phrase>(paths.synonyms(uid))
  return { items: [...items].sort((a, b) => a.order - b.order), loading }
}

// ---------- 저장 ----------

export type PhraseDraft = Pick<Phrase, 'text' | 'alts' | 'catId' | 'subId' | 'when' | 'memo'>

/** '[]'나 '[  ]'로 적어도 인물 자리로 알아보게 한 모양으로 맞춘다. */
const tidy = (text: string) => text.replace(/\[\s*\]/g, '[ ]').trim()

const clean = (d: PhraseDraft): PhraseDraft => ({
  ...d,
  text: tidy(d.text),
  alts: [...new Set(d.alts.map(tidy).filter(Boolean))],
  when: d.when.trim(),
  memo: d.memo.trim(),
})

export function addPhrase(uid: string, draft: PhraseDraft): string {
  return createDoc<Phrase>(paths.synonyms(uid), { ...clean(draft), moods: [], starred: false, order: orderAtTop() })
}

export function savePhrase(uid: string, id: string, draft: PhraseDraft): void {
  patchDoc<Phrase>(paths.synonyms(uid), id, clean(draft) as DocPatch<Phrase>)
}

export function starPhrase(uid: string, p: Phrase): void {
  patchDoc<Phrase>(paths.synonyms(uid), p.id, { starred: !p.starred })
}

export const trashPhrase = (uid: string, id: string) => trashMany([{ path: paths.synonyms(uid), id }], null)
export const restorePhrase = (uid: string, id: string) => restoreMany([{ path: paths.synonyms(uid), id }])

/** 처음 표현을 넣는다. 한 번 넣으면 단추가 사라진다(phrasesSeeded). */
export function seedPhrases(uid: string): void {
  // id가 정해져 있어 두 기기에서 함께 눌러도 겹치지 않는다.
  createDocs<Phrase>(
    paths.synonyms(uid),
    SEED_PHRASES.map(([subId, text, alts, when, memo = ''], i) => ({
      id: `seed-${String(i + 1).padStart(2, '0')}`,
      data: { text, alts: alts.split(' / '), catId: 'line', subId, when, memo, moods: [], starred: false, order: i },
    })),
  )
  upsertSingleton<SyncSettings>(paths.syncSettings(uid), { phrasesSeeded: true })
}

// ---------- 인물 자리와 조사 ----------

export interface PhrasePart {
  text: string
  /** 인물 자리 */
  slot: boolean
}

const SLOT = /(\[ \](?:이\/가|은\/는|을\/를|과\/와|으로\/로|아\/야)?)/
const RIEUL = 8

/** '[ ]' 자리에 이름을 넣고 뒤의 '이/가' 같은 조사를 받침에 맞춘다. 이름이 없거나 한글로 끝나지 않으면 조사는 그대로 둔다. */
export function phraseParts(text: string, name = ''): PhrasePart[] {
  const who = name.trim()
  const code = who.charCodeAt(who.length - 1)
  const final = code >= 0xac00 && code <= 0xd7a3 ? (code - 0xac00) % 28 : null
  return text.split(SLOT).flatMap((piece): PhrasePart[] => {
    if (!piece.startsWith('[ ]')) return piece ? [{ text: piece, slot: false }] : []
    let josa = piece.slice(3)
    if (josa && who && final !== null) {
      const [withFinal, without] = josa.split('/')
      josa = final === 0 || (withFinal === '으로' && final === RIEUL) ? without : withFinal
    }
    return [{ text: who || '[ ]', slot: true }, ...(josa ? [{ text: josa, slot: false }] : [])]
  })
}

export const phraseText = (text: string, name = '') =>
  phraseParts(text, name)
    .map((p) => p.text)
    .join('')

// ---------- 분류와 찾기 ----------

export interface PhrasePick {
  /** null이면 전체, 'none'이면 미분류 */
  catId: string | null
  subId?: string | null
}

/** 지운 분류의 표현은 미분류로 본다. 문서는 고치지 않는다. */
export function placeOf(p: Pick<Phrase, 'catId' | 'subId'>, cats: PhraseCategory[]): { cat: PhraseCategory | null; sub: { id: string; name: string } | null } {
  const found = cats.find((c) => c.id === p.catId) ?? null
  return { cat: found, sub: found?.subs.find((s) => s.id === p.subId) ?? null }
}

export function inPick(p: Phrase, pick: PhrasePick, cats: PhraseCategory[]): boolean {
  if (pick.catId === null) return true
  const at = placeOf(p, cats)
  if (pick.catId === 'none') return !at.cat
  return at.cat?.id === pick.catId && (!pick.subId || at.sub?.id === pick.subId)
}

export function findPhrases(items: Phrase[], query: string, cats: PhraseCategory[]): Phrase[] {
  const terms = searchTerms(query)
  if (!terms.length) return items
  return items.filter((p) => {
    const at = placeOf(p, cats)
    const all = [p.text, ...p.alts, p.when, p.memo, ...(p.moods ?? []), at.cat?.name ?? '', at.sub?.name ?? ''].join('\n').toLowerCase()
    return terms.every((t) => all.includes(t))
  })
}

// ---------- 인물 자리에 넣을 이름 (기기별) ----------

const NAME_KEY = 'plotter.phraseName'
const listeners = new Set<() => void>()
const readName = () => localStorage.getItem(NAME_KEY) ?? ''

export function usePhraseName(): [string, (name: string) => void] {
  const name = useSyncExternalStore((fn) => {
    listeners.add(fn)
    window.addEventListener('storage', fn)
    return () => {
      listeners.delete(fn)
      window.removeEventListener('storage', fn)
    }
  }, readName)
  return [
    name,
    (next) => {
      localStorage.setItem(NAME_KEY, next)
      listeners.forEach((fn) => fn())
    },
  ]
}
