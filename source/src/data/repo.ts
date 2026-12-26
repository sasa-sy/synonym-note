import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type DocumentSnapshot,
  type FirestoreError,
} from 'firebase/firestore'
import { getDb } from './firebase'
import type { CollectionPath, DocPath } from './paths'
import { trackWrite } from './syncStatus'
import type { DocMeta, DocPatch, NewDoc } from './types'

/** 저장 함수. 플로터의 src/data/repo.ts에서 이 앱이 쓰는 것만 옮겼다. */

const col = (path: CollectionPath) => collection(getDb(), path[0], ...path.slice(1))
const ref = (path: DocPath) => doc(getDb(), path[0], ...path.slice(1))
const refIn = (path: CollectionPath, id: string) => doc(col(path), id)

function fromSnap<T extends DocMeta>(snap: DocumentSnapshot<DocumentData>): T {
  // 서버 시각이 아직 정해지지 않은 로컬 쓰기는 추정값을 쓴다.
  return { id: snap.id, ...snap.data({ serverTimestamps: 'estimate' }) } as T
}

/** 서버가 구독을 끊었을 때 다시 해 볼 오류. 나머지는 다시 해도 같은 오류가 난다. */
const RETRY = new Set(['permission-denied', 'unauthenticated', 'unavailable', 'internal', 'unknown', 'aborted', 'cancelled', 'deadline-exceeded', 'resource-exhausted'])
const RETRY_FIRST = 2_000
const RETRY_MAX = 60_000

/**
 * 구독이 끊기면 다시 잇는다. Firestore는 오류가 한 번 나면 그 구독을 끝내고 되살리지 않는다.
 * 그대로 두면 저장은 되는데 화면에는 새로 만든 것이 나오지 않는다(예: 보안 규칙을 바꾸는 동안 잠깐 거절됐을 때).
 * 간격은 2초에서 1분까지 늘리고, 창으로 돌아오면 바로 잇는다.
 */
function keepAlive(start: (onError: (err: FirestoreError) => void) => () => void, onError: (err: Error) => void): () => void {
  let stop = () => {}
  let closed = false
  let timer = 0
  let delay = RETRY_FIRST
  let startedAt = 0
  const run = () => {
    window.clearTimeout(timer)
    window.removeEventListener('focus', run)
    startedAt = Date.now()
    stop = start((err) => {
      if (closed) return
      onError(err)
      if (!RETRY.has(err.code)) return
      // 한동안 잘 이어져 있었으면 처음 간격부터 다시 센다.
      if (Date.now() - startedAt > RETRY_MAX) delay = RETRY_FIRST
      timer = window.setTimeout(run, delay)
      delay = Math.min(delay * 2, RETRY_MAX)
      window.addEventListener('focus', run)
    })
  }
  run()
  return () => {
    closed = true
    window.clearTimeout(timer)
    window.removeEventListener('focus', run)
    stop()
  }
}

export type Scope = 'active' | 'trash' | 'all'

/** 컬렉션 실시간 구독. 돌려준 함수를 부르면 구독을 끝낸다. */
export function subscribeCollection<T extends DocMeta>(
  path: CollectionPath,
  onData: (items: T[]) => void,
  onError: (err: Error) => void,
  { scope = 'active' }: { scope?: Scope } = {},
): () => void {
  const scopeFilter = scope === 'active' ? [where('deletedAt', '==', null)] : scope === 'trash' ? [where('deletedAt', '!=', null)] : []
  const q = query(col(path), ...scopeFilter)
  return keepAlive((fail) => onSnapshot(q, (snap) => onData(snap.docs.map((d) => fromSnap<T>(d))), fail), onError)
}

/** 문서 하나 실시간 구독. 문서가 없으면 null. */
export function subscribeDoc<T extends DocMeta>(
  path: DocPath,
  onData: (item: T | null) => void,
  onError: (err: Error) => void,
): () => void {
  return keepAlive((fail) => onSnapshot(ref(path), (snap) => onData(snap.exists() ? fromSnap<T>(snap) : null), fail), onError)
}

/** 새 문서를 만들고 id를 돌려준다. */
export function createDoc<T extends DocMeta>(path: CollectionPath, data: NewDoc<T>, id?: string): string {
  const r = id ? refIn(path, id) : doc(col(path))
  trackWrite(
    setDoc(r, {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      deletedAt: null,
    }),
  )
  return r.id
}

/** 정해진 id로 여러 문서를 한꺼번에 만든다 (450개까지). 모두 저장되거나 하나도 저장되지 않는다. */
export function createDocs<T extends DocMeta>(path: CollectionPath, docs: { id: string; data: NewDoc<T> }[]): void {
  const batch = writeBatch(getDb())
  const now = serverTimestamp()
  for (const d of docs) batch.set(refIn(path, d.id), { ...d.data, createdAt: now, updatedAt: now, deletedAt: null })
  trackWrite(batch.commit())
}

/** 일부 값만 고친다. */
export function patchDoc<T extends DocMeta>(path: CollectionPath, id: string, patch: DocPatch<T>): void {
  trackWrite(updateDoc(refIn(path, id), { ...patch, updatedAt: serverTimestamp() }))
}

/** 문서 하나로 된 데이터(world/main 등)를 만들거나 합쳐서 저장한다. */
export function upsertSingleton<T extends DocMeta>(path: DocPath, patch: DocPatch<T>): void {
  trackWrite(setDoc(ref(path), { ...patch, updatedAt: serverTimestamp(), deletedAt: null }, { merge: true }))
}

export interface DocRef {
  path: CollectionPath
  id: string
}

/** 휴지통으로 옮긴다. 지운 표현은 플로터의 휴지통에 보이고 30일 뒤에 플로터가 지운다. */
export function trashMany(refs: DocRef[], group: string | null): void {
  const batch = writeBatch(getDb())
  for (const r of refs) batch.update(refIn(r.path, r.id), { deletedAt: serverTimestamp(), updatedAt: serverTimestamp(), trashGroup: group })
  trackWrite(batch.commit())
}

export function restoreMany(refs: DocRef[]): void {
  const batch = writeBatch(getDb())
  for (const r of refs) batch.update(refIn(r.path, r.id), { deletedAt: null, updatedAt: serverTimestamp(), trashGroup: null })
  trackWrite(batch.commit())
}
