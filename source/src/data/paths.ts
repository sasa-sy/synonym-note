/** Firestore 경로. 플로터와 같은 자리를 쓴다. 다른 자리는 읽지도 쓰지도 않는다. */
export type CollectionPath = readonly string[]
export type DocPath = readonly string[]

export const paths = {
  synonyms: (uid: string): CollectionPath => ['users', uid, 'synonyms'],
  /** 분류(phraseCats)와 처음 표현을 넣었는지(phrasesSeeded)만 쓴다. */
  syncSettings: (uid: string): DocPath => ['users', uid, 'settings', 'sync'],
}
