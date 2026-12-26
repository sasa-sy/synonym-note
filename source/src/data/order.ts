/**
 * 사용자 지정 순서. 작은 값이 앞이다.
 * 옮긴 항목 하나의 order만 앞뒤 값의 중간으로 바꾼다.
 */
const GAP = 1024

export function orderBetween(prev: number | undefined, next: number | undefined): number {
  if (prev === undefined && next === undefined) return 0
  if (prev === undefined) return next! - GAP
  if (next === undefined) return prev + GAP
  return (prev + next) / 2
}

/** 맨 앞에 넣을 order (새로 만든 항목이 위에 오도록) */
export function orderAtTop(): number {
  return -Date.now()
}

/** 맨 뒤에 넣을 order */
export function orderAtEnd(): number {
  return Date.now()
}

/** 목록에서 한 항목을 to 위치로 옮긴다 (끌어서 순서 바꾸기) */
export function moveById<T, K extends keyof T>(list: T[], id: string, to: number, field: K = 'id' as K): T[] {
  const from = list.findIndex((x) => x[field] === id)
  if (from < 0) return list
  const next = [...list]
  const [x] = next.splice(from, 1)
  next.splice(to, 0, x)
  return next
}
