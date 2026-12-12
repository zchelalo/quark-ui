import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/app/tokens.css'
import '@/app/app.css'
import { App } from '@/App'

const container = document.getElementById('root')

if (!container) {
  throw new Error('Falta #root.')
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
