/** 지금 화면 위에 고정된 높이. 끌어 옮길 때 자동 스크롤이 시작되는 자리를 정하는 데 쓴다. */
export const pinnedHeight = (scroller: HTMLElement | null) => parseFloat(scroller?.style.getPropertyValue('--pin-height') ?? '') || 0
