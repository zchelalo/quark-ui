import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/app/tokens.css'
import '@/app/themes/clinical.css'
import '@/app/themes/editorial.css'
import '@/app/base.css'
import { CatalogApp } from '@/catalog/catalog-app'

const container = document.getElementById('root')

if (!container) {
  throw new Error('No se encontró el nodo #root de la aplicación.')
}

createRoot(container).render(
  <StrictMode>
    <CatalogApp />
  </StrictMode>,
)
