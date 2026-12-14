import { type MouseEvent, useEffect, useState } from 'react'
import styles from '@/catalog/catalog.module.css'
import { CatalogComponents } from '@/catalog/catalog-components'
import { CatalogHeader } from '@/catalog/catalog-header'
import { CatalogHome } from '@/catalog/catalog-home'
import { CatalogInstall } from '@/catalog/catalog-install'
import { CatalogExamples } from '@/catalog/examples-view'
import {
  BRAND_STORAGE_KEY,
  type BrandPreference,
  DENSITY_STORAGE_KEY,
  type DensityPreference,
  readStoredBrand,
  readStoredDensity,
  readStoredTheme,
  resolveTheme,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from '@/catalog/preferences'
import { useCatalogNavigation } from '@/catalog/use-catalog-navigation'
import { Link } from '@/components/atoms/link'

export function CatalogApp() {
  const route = useCatalogNavigation()
  const view = route.view
  const [preference, setPreference] = useState<ThemePreference>(readStoredTheme)
  const [brand, setBrand] = useState<BrandPreference>(readStoredBrand)
  const [density, setDensity] = useState<DensityPreference>(readStoredDensity)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      document.documentElement.dataset.theme = resolveTheme(preference)
    }

    applyTheme()
    if (preference !== 'system') {
      return
    }
    media.addEventListener('change', applyTheme)
    return () => media.removeEventListener('change', applyTheme)
  }, [preference])

  useEffect(() => {
    const root = document.documentElement
    if (brand === 'base') {
      root.removeAttribute('data-brand')
    } else {
      root.dataset.brand = brand
    }
    try {
      window.localStorage.setItem(BRAND_STORAGE_KEY, brand)
    } catch {
      // Preference persistence is a progressive enhancement.
    }
  }, [brand])

  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference)
    } catch {
      // Preference persistence is a progressive enhancement.
    }
  }, [preference])

  useEffect(() => {
    try {
      window.localStorage.setItem(DENSITY_STORAGE_KEY, density)
    } catch {
      // Preference persistence is a progressive enhancement.
    }
  }, [density])

  function handleBackToTop(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    event.preventDefault()
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? 'auto' : 'smooth',
    })
    const heading = document.querySelector<HTMLElement>('main h1, main h2')
    if (heading !== null) {
      if (!heading.hasAttribute('tabindex')) {
        heading.setAttribute('tabindex', '-1')
      }
      heading.focus({ preventScroll: true })
    }
  }

  return (
    <div className={styles.page} data-density={density}>
      <a className={styles.skipLink} href="#contenido">
        Saltar al contenido
      </a>

      <CatalogHeader
        brand={brand}
        density={density}
        onBrandChange={setBrand}
        onDensityChange={setDensity}
        onThemeChange={setPreference}
        preference={preference}
        view={view}
      />

      <main className={styles.main} id="contenido">
        {view === 'inicio' ? <CatalogHome /> : null}
        {view === 'ejemplos' ? <CatalogExamples /> : null}
        {view === 'componentes' ? (
          <CatalogComponents targetId={route.targetId} />
        ) : null}
        {view === 'instalacion' ? <CatalogInstall /> : null}
      </main>

      <footer className={styles.siteFooter}>
        <div className={styles.footerInner}>
          <p>
            quark-ui · Componentes de código fuente. Sin capa de ejecución ni
            dependencias ocultas en los componentes.
          </p>
          <Link href="#inicio" onClick={handleBackToTop}>
            Volver arriba
          </Link>
        </div>
      </footer>
    </div>
  )
}
