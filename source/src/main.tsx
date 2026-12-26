import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/noto-sans-kr'
import './themes/default/tokens.css'
import './themes/default/decor.css'
import './styles/base.css'
import './components/ui/ui.css'
import './styles/app.css'
import { App } from './app/App'
import { applyMode } from './app/mode'

applyMode()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
