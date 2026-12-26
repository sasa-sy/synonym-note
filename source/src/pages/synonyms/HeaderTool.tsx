import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useMode, type Mode } from '../../app/mode'
import { Icon } from '../../components/Icon'
import { Dialog } from '../../components/ui/Dialog'
import { signOutUser } from '../../data/auth'
import { useSignedInUser } from '../../data/authContext'
import { linkedGoogleEmail } from '../../data/googleAuth'
import { clearSyncError, useSyncStatus } from '../../data/syncStatus'

const MODES: [Mode, string][] = [
  ['system', '기기 설정'],
  ['light', '밝게'],
  ['dark', '어둡게'],
]
const PLOTTER = 'https://plotter-one-sand.vercel.app/synonyms'

/** 제목 줄의 메뉴. 플로터에서는 이 자리에 웹앱을 여는 단추가 있다. */
export function HeaderTool() {
  const [open, setOpen] = useState(false)
  const { user, account } = useSignedInUser()
  const { online, pendingWrites, lastError } = useSyncStatus()
  const [mode, setMode] = useMode()
  const google = linkedGoogleEmail(user)
  const [icon, text] = lastError
    ? (['cloudOff', '저장하지 못한 것이 있습니다'] as const)
    : !online
      ? (['cloudOff', pendingWrites ? '인터넷이 끊겼습니다. 다시 연결되면 올립니다' : '인터넷이 끊겼습니다'] as const)
      : pendingWrites
        ? (['cloudUp', '올리는 중'] as const)
        : (['cloudOk', '모두 저장했습니다'] as const)
  const warn = !!lastError || !online

  const leave = () => {
    if (pendingWrites && !window.confirm('아직 올리지 못한 것이 있습니다. 로그아웃하면 다시 로그인할 때까지 올라가지 않습니다. 로그아웃할까요?')) return
    void signOutUser()
  }

  return (
    <>
      <button type="button" className={'button note-menu' + (warn ? ' is-warn' : '')} aria-label={warn ? `메뉴 (${text})` : '메뉴'} title={warn ? text : '메뉴'} onClick={() => setOpen(true)}>
        <Icon name={warn ? 'cloudOff' : 'menu'} size="s" />
      </button>
      {open && createPortal(
        <Dialog title="메뉴" onClose={() => setOpen(false)}>
          <dl className="note-info">
            <dt>계정</dt>
            <dd>
              {account}
              {google && google !== account && <span className="faint small"> {google}</span>}
            </dd>
            <dt>동기화</dt>
            <dd>
              <Icon name={icon} size="s" /> {text}
              {lastError && (
                <button type="button" className="button button--small" onClick={clearSyncError}>
                  확인
                </button>
              )}
            </dd>
            <dt>화면</dt>
            <dd role="group" aria-label="화면 모드">
              {MODES.map(([m, label]) => (
                <button key={m} type="button" className={'filter-chip' + (mode === m ? ' is-selected' : '')} aria-pressed={mode === m} onClick={() => setMode(m)}>
                  {label}
                </button>
              ))}
            </dd>
          </dl>
          <p className="faint small">플로터의 유의어 노트와 같은 자료입니다. 삭제한 표현은 플로터의 휴지통에 30일 동안 있습니다.</p>
          <div className="note-foot">
            <a className="button" href={PLOTTER} target="_blank" rel="noreferrer">
              플로터 열기
            </a>
            <button type="button" className="button" onClick={leave}>
              로그아웃
            </button>
          </div>
        </Dialog>,
        document.body,
      )}
    </>
  )
}
