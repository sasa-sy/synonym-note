// 플로터와 똑같이 쓰는 파일을 베껴 온다: npm run pull (플로터 저장소를 이 저장소 옆에 두거나 PLOTTER로 위치를 알린다)
// 여기 적은 파일은 이 저장소에서 고치지 않는다. 플로터에서 고친 뒤 다시 베낀다.
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const from = resolve(process.env.PLOTTER ?? '../../plotter', 'src')
const FILES = [
  'data/synonyms.ts',
  'data/synonymSeed.ts',
  'data/order.ts',
  'data/hooks.ts',
  'data/syncStatus.ts',
  'data/firebase.ts',
  'data/auth.ts',
  'data/googleAuth.ts',
  'data/access.ts',
  'data/authContext.ts',
  'data/AuthProvider.tsx',
  'pages/synonyms/SynonymsPage.tsx',
  'pages/synonyms/PhraseForm.tsx',
  'pages/synonyms/PhraseText.tsx',
  'pages/synonyms/CategoryDialog.tsx',
  'pages/synonyms/useNotice.ts',
  'pages/synonyms/synonyms.css',
  'pages/login/login.css',
  'pages/login/AccountId.tsx',
  'components/ui/SidePanel.tsx',
  'components/ui/Dialog.tsx',
  'components/ui/InlineEdit.tsx',
  'components/ui/Pin.tsx',
  'components/ui/pin.css',
  'components/ui/pinnedHeight.ts',
  'components/ui/ui.css',
  'app/UpdatePrompt.tsx',
  'app/update.css',
  'styles/base.css',
  'themes/default/tokens.css',
  'themes/default/decor.css',
]
for (const f of FILES) {
  const to = resolve('src', f)
  mkdirSync(dirname(to), { recursive: true })
  copyFileSync(resolve(from, f), to)
}
console.log(`${FILES.length}개를 베꼈습니다.`)
