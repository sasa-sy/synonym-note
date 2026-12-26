import { useSyncExternalStore } from 'react'

/** 화면 모드(기기별). 색은 플로터의 기본 테마를 쓴다. */
export type Mode = 'system' | 'light' | 'dark'
const KEY = 'synonymNote.mode'
const dark = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

const read = (): Mode => {
  const v = localStorage.getItem(KEY)
  return v === 'light' || v === 'dark' ? v : 'system'
}

export function applyMode(): void {
  const mode = read()
  const root = document.documentElement
  root.dataset.theme = 'default'
  root.dataset.contrast = 'normal'
  root.dataset.mode = mode === 'system' ? (dark.matches ? 'dark' : 'light') : mode
}
dark.addEventListener('change', applyMode)

export function useMode(): [Mode, (m: Mode) => void] {
  const mode = useSyncExternalStore((fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, read)
  return [
    mode,
    (m) => {
      localStorage.setItem(KEY, m)
      applyMode()
      listeners.forEach((fn) => fn())
    },
  ]
}
