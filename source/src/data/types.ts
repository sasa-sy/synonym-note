import type { Timestamp } from 'firebase/firestore'

/** 플로터의 src/data/types.ts 가운데 이 앱이 쓰는 것. 꼴이 같아야 한다. */
export interface DocMeta {
  id: string
  createdAt: Timestamp
  updatedAt: Timestamp
  deletedAt: Timestamp | null
  trashGroup?: string | null
}
export type NewDoc<T extends DocMeta> = Omit<T, keyof DocMeta>
export type DocPatch<T extends DocMeta> = Partial<NewDoc<T>>

export interface Phrase extends DocMeta {
  text: string
  alts: string[]
  catId: string | null
  subId: string | null
  when: string
  memo: string
  moods?: string[]
  starred: boolean
  order: number
}
export interface PhraseCategory {
  id: string
  name: string
  subs: { id: string; name: string }[]
}
export interface SyncSettings extends DocMeta {
  phraseCats?: PhraseCategory[]
  phrasesSeeded?: boolean
}
