import { useEffect, useState } from 'react'
import type { CollectionPath, DocPath } from './paths'
import { subscribeCollection, subscribeDoc, type Scope } from './repo'
import type { DocMeta } from './types'

export interface CollectionState<T> {
  items: T[]
  loading: boolean
  error: string | null
}

/** 컬렉션 실시간 구독 훅. path가 null이면 구독하지 않는다. */
export function useCollection<T extends DocMeta>(path: CollectionPath | null, scope: Scope = 'active'): CollectionState<T> {
  const key = path ? `${path.join('/')}#${scope}` : null
  const [state, setState] = useState<CollectionState<T> & { key: string | null }>({
    items: [],
    loading: !!key,
    error: null,
    key,
  })

  useEffect(() => {
    if (!key) return
    const p = key.split('#')[0].split('/')
    return subscribeCollection<T>(
      p,
      (items) => setState({ items, loading: false, error: null, key }),
      (err) => setState((s) => ({ ...s, loading: false, error: err.message, key })),
      { scope },
    )
  }, [key, scope])

  // 경로가 바뀐 직후에는 이전 경로의 결과를 보여 주지 않는다.
  if (state.key !== key) return { items: [], loading: !!key, error: null }
  return state
}

/** 문서 하나 실시간 구독 훅 */
export function useDocument<T extends DocMeta>(path: DocPath | null): { data: T | null; loading: boolean } {
  const key = path ? path.join('/') : null
  const [state, setState] = useState<{ data: T | null; loading: boolean; key: string | null }>({
    data: null,
    loading: !!key,
    key,
  })

  useEffect(() => {
    if (!key) return
    return subscribeDoc<T>(
      key.split('/'),
      (data) => setState({ data, loading: false, key }),
      () => setState({ data: null, loading: false, key }),
    )
  }, [key])

  if (state.key !== key) return { data: null, loading: !!key }
  return state
}

/**
 * 여러 컬렉션을 한꺼번에 구독한다 (예: 모든 플롯 묶음의 캐릭터 휴지통).
 * entries의 key별로 결과를 돌려준다.
 */
export function useCollectionsByKey<T extends DocMeta>(
  entries: { key: string; path: CollectionPath }[],
  scope: Scope = 'active',
): { byKey: Record<string, T[]>; loading: boolean } {
  const sig = entries.map((e) => `${e.key}=${e.path.join('/')}`).join(',') + '#' + scope
  const [state, setState] = useState<{ sig: string; byKey: Record<string, T[]> }>({ sig: '', byKey: {} })

  useEffect(() => {
    const list = sig.split('#')[0]
    if (!list) return
    const parsed = list.split(',').map((x) => {
      const [key, p] = x.split('=')
      return { key, path: p.split('/') }
    })
    const unsubs = parsed.map(({ key, path }) =>
      subscribeCollection<T>(
        path,
        (items) => setState((s) => ({ sig, byKey: { ...(s.sig === sig ? s.byKey : {}), [key]: items } })),
        (err) => console.warn('[plotter] 구독 실패', err),
        { scope },
      ),
    )
    return () => unsubs.forEach((u) => u())
  }, [sig, scope])

  const byKey = state.sig === sig ? state.byKey : {}
  const loading = entries.some((e) => !(e.key in byKey))
  return { byKey, loading }
}
