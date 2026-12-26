import { useSyncExternalStore } from 'react'

/**
 * 동기화 상태: 인터넷 연결 여부와 서버에 아직 반영되지 않은 쓰기 수.
 * Firestore는 오프라인에서도 쓰기를 바로 로컬에 반영하고, 서버가 받으면 Promise가 끝난다.
 */
export interface SyncState {
  online: boolean
  pendingWrites: number
  lastError: string | null
}

let state: SyncState = {
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  pendingWrites: 0,
  lastError: null,
}
const listeners = new Set<() => void>()

function set(patch: Partial<SyncState>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => set({ online: true }))
  window.addEventListener('offline', () => set({ online: false }))
}

/** 쓰기 작업을 추적한다. 화면은 이 Promise를 기다리지 않아도 된다(오프라인에서는 오래 걸린다). */
export function trackWrite(p: Promise<unknown>): void {
  set({ pendingWrites: state.pendingWrites + 1 })
  p.then(
    () => set({ pendingWrites: state.pendingWrites - 1 }),
    (err: unknown) => {
      console.error('[plotter] 저장 실패', err)
      set({
        pendingWrites: state.pendingWrites - 1,
        lastError: err instanceof Error ? err.message : String(err),
      })
    },
  )
}

export function clearSyncError(): void {
  set({ lastError: null })
}

export function useSyncStatus(): SyncState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
  )
}
