export type CatalogView = 'inicio' | 'ejemplos' | 'componentes' | 'instalacion'

export interface CatalogRoute {
  view: CatalogView
  targetId: string | null
  /** Changes whenever a hash navigation should move focus. */
  navigationId: number
}

const demoAnchors = new Set([
  'ejemplos',
  'fundamentos',
  'acciones',
  'formularios',
  'interacciones',
  'navegacion',
  'composicion',
  'datos',
  'layouts',
])

function decodeHash(hash: string): string | null {
  if (!hash.startsWith('#') || hash.length < 2) {
    return null
  }
  try {
    return decodeURIComponent(hash.slice(1))
  } catch {
    return null
  }
}

export function parseCatalogHash(
  hash: string,
  currentView: CatalogView,
): Omit<CatalogRoute, 'navigationId'> {
  const id = decodeHash(hash)

  if (id === null) {
    return { view: 'inicio', targetId: null }
  }
  if (id === 'contenido') {
    return { view: currentView, targetId: id }
  }
  if (id === 'inicio') {
    return { view: 'inicio', targetId: 'inicio' }
  }
  if (demoAnchors.has(id) || id.startsWith('ejemplo-')) {
    return { view: 'ejemplos', targetId: id }
  }
  if (id === 'componente-temas') {
    return { view: 'componentes', targetId: 'componente-theme-clinical' }
  }
  if (id === 'componentes' || id.startsWith('componente-')) {
    return { view: 'componentes', targetId: id }
  }
  if (id === 'instalacion' || id === 'personalizacion') {
    return { view: 'instalacion', targetId: id }
  }

  return { view: 'inicio', targetId: null }
}
