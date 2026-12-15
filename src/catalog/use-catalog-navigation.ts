import { useLayoutEffect, useState } from 'react'
import { type CatalogRoute, parseCatalogHash } from '@/catalog/catalog-view'

const HEADER_OFFSET_VAR = '--catalog-header-offset'
const LANDING_GAP = 8
let navigationSequence = 0

function nextNavigationId(): number {
  navigationSequence += 1
  return navigationSequence
}

function readRoute(
  currentView: CatalogRoute['view'],
  fallbackToView = false,
): CatalogRoute {
  const parsed = parseCatalogHash(window.location.hash, currentView)
  return {
    view: parsed.view,
    targetId: parsed.targetId ?? (fallbackToView ? parsed.view : null),
    navigationId: nextNavigationId(),
  }
}

function headingFor(target: HTMLElement): HTMLElement {
  if (target.matches('h1, h2, h3, h4, h5, h6') || target.id === 'contenido') {
    return target
  }
  return target.querySelector<HTMLElement>('h1, h2, h3, h4, h5, h6') ?? target
}

export function useCatalogNavigation(): CatalogRoute {
  const [route, setRoute] = useState<CatalogRoute>(() => readRoute('inicio'))

  useLayoutEffect(() => {
    const header = document.querySelector<HTMLElement>('header')
    const root = document.documentElement
    const updateOffset = () => {
      root.style.setProperty(
        HEADER_OFFSET_VAR,
        `${header?.getBoundingClientRect().height ?? 0}px`,
      )
    }

    updateOffset()

    if (header === null || typeof ResizeObserver === 'undefined') {
      return
    }
    const observer = new ResizeObserver(updateOffset)
    observer.observe(header)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const onHashChange = () => {
      setRoute((current) => readRoute(current.view, true))
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useLayoutEffect(() => {
    const id = route.targetId
    if (id === null || !route.navigationId) {
      return
    }
    let target = document.getElementById(id)
    if (target === null && id.startsWith('ejemplo-')) {
      target = document.getElementById('ejemplos')
    }
    if (target === null) {
      return
    }

    const header = document.querySelector<HTMLElement>('header')
    const offset = (header?.getBoundingClientRect().height ?? 0) + LANDING_GAP
    const top = target.getBoundingClientRect().top + window.scrollY - offset
    window.scrollTo({ top: Math.max(0, top), behavior: 'auto' })

    const heading = headingFor(target)
    if (!heading.hasAttribute('tabindex')) {
      heading.setAttribute('tabindex', '-1')
    }
    heading.focus({ preventScroll: true })
  }, [route.navigationId, route.targetId])

  return route
}
