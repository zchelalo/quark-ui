import { useLayoutEffect } from 'react'

const HEADER_OFFSET_VAR = '--catalog-header-offset'
const LANDING_GAP = 8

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

function headingFor(target: HTMLElement): HTMLElement {
  if (target.matches('h1, h2, h3, h4, h5, h6')) {
    return target
  }
  return target.querySelector<HTMLElement>('h1, h2, h3, h4, h5, h6') ?? target
}

export function useCatalogNavigation(): void {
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
    const id = decodeHash(window.location.hash)
    if (id === null) {
      return
    }

    const target = document.getElementById(id)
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
  }, [])
}
