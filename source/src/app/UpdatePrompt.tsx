import { useRegisterSW } from 'virtual:pwa-register/react'
import { Icon } from '../components/Icon'
import './update.css'

/** 새 버전이 배포되면 화면 아래에 알림을 띄운다. 누르기 전에는 바꾸지 않는다(쓰는 중 새로고침 방지). */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // 오래 켜 둔 창도 한 시간마다 새 버전을 확인한다.
      if (reg) window.setInterval(() => void reg.update(), 60 * 60 * 1000)
    },
  })
  if (!needRefresh) return null
  return (
    <div className="update-toast" role="status">
      <Icon name="refresh" size="s" />
      <span>새 버전이 있습니다</span>
      <button type="button" className="button button--small button--primary" onClick={() => void updateServiceWorker(true)}>
        새로고침
      </button>
      <button type="button" className="icon-button" aria-label="나중에" onClick={() => setNeedRefresh(false)}>
        <Icon name="close" size="s" />
      </button>
    </div>
  )
}
