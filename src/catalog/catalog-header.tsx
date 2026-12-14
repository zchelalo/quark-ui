import { type MouseEvent, useState } from 'react'
import styles from '@/catalog/catalog.module.css'
import type { CatalogView } from '@/catalog/catalog-view'
import {
  type BrandPreference,
  brandOptions,
  type DensityPreference,
  densityOptions,
  type ThemePreference,
  themeOptions,
} from '@/catalog/preferences'
import { Button } from '@/components/atoms/button'
import { Popover } from '@/components/molecules/popover'

interface CatalogHeaderProps {
  brand: BrandPreference
  density: DensityPreference
  onBrandChange: (brand: BrandPreference) => void
  onDensityChange: (density: DensityPreference) => void
  onThemeChange: (preference: ThemePreference) => void
  preference: ThemePreference
  view: CatalogView
}

const navigationItems: { href: string; label: string; view: CatalogView }[] = [
  { href: '#ejemplos', label: 'Ejemplos', view: 'ejemplos' },
  { href: '#componentes', label: 'Componentes', view: 'componentes' },
  { href: '#instalacion', label: 'Instalación', view: 'instalacion' },
]

function focusSameHash(href: string) {
  const id = href.slice(1)
  const target = document.getElementById(id)
  if (target === null) {
    return
  }
  const heading = target.matches('h1, h2, h3, h4, h5, h6')
    ? target
    : target.querySelector<HTMLElement>('h1, h2, h3')
  const header = document.querySelector<HTMLElement>('header')
  const offset = (header?.getBoundingClientRect().height ?? 0) + 8
  window.scrollTo({
    top: Math.max(
      0,
      target.getBoundingClientRect().top + window.scrollY - offset,
    ),
    behavior: 'auto',
  })
  if (heading) {
    if (!heading.hasAttribute('tabindex')) {
      heading.setAttribute('tabindex', '-1')
    }
    heading.focus({ preventScroll: true })
  }
}

export function CatalogHeader({
  brand,
  density,
  onBrandChange,
  onDensityChange,
  onThemeChange,
  preference,
  view,
}: CatalogHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [preferencesOpen, setPreferencesOpen] = useState(false)

  const handleNavigation = (
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    setMenuOpen(false)
    if (window.location.hash === href) {
      event.preventDefault()
      focusSameHash(href)
    }
  }

  return (
    <header className={styles.siteHeader}>
      <div className={styles.headerInner}>
        <a className={styles.brand} href="#inicio">
          <span aria-hidden="true" className={styles.brandMark}>
            <svg
              aria-hidden="true"
              fill="none"
              focusable="false"
              viewBox="0 0 32 32"
            >
              <rect
                fill="currentColor"
                height="14"
                rx="5"
                width="14"
                x="7"
                y="7"
              />
              <circle
                cx="22"
                cy="22"
                fill="currentColor"
                opacity="0.55"
                r="4.5"
              />
            </svg>
          </span>
          <span>quark-ui</span>
        </a>

        <nav aria-label="Navegación principal" className={styles.desktopNav}>
          {navigationItems.map((item) => (
            <a
              aria-current={view === item.view ? 'page' : undefined}
              className={styles.navLink}
              href={item.href}
              key={item.view}
              onClick={(event) => handleNavigation(event, item.href)}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className={styles.headerActions}>
          <div className={styles.mobileNav}>
            <Popover
              content={
                <nav
                  aria-label="Navegación principal"
                  className={styles.mobileMenu}
                >
                  {navigationItems.map((item) => (
                    <a
                      aria-current={view === item.view ? 'page' : undefined}
                      className={styles.mobileNavLink}
                      href={item.href}
                      key={item.view}
                      onClick={(event) => handleNavigation(event, item.href)}
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>
              }
              label="Navegación del catálogo"
              onOpenChange={setMenuOpen}
              open={menuOpen}
            >
              <Button appearance="outlined" size="sm" variant="default">
                Menú
              </Button>
            </Popover>
          </div>

          <Popover
            content={
              <div className={styles.preferencesPanel}>
                <fieldset className={styles.preferenceGroup}>
                  <legend className={styles.preferenceLabel}>Tema</legend>
                  <div className={styles.segmentGroup}>
                    {themeOptions.map((option) => (
                      <button
                        aria-pressed={preference === option.value}
                        className={styles.segmentOption}
                        key={option.value}
                        onClick={() => onThemeChange(option.value)}
                        type="button"
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset className={styles.preferenceGroup}>
                  <legend className={styles.preferenceLabel}>Marca</legend>
                  <div className={styles.segmentGroup}>
                    {brandOptions.map((option) => (
                      <button
                        aria-pressed={brand === option.value}
                        className={styles.segmentOption}
                        key={option.value}
                        onClick={() => onBrandChange(option.value)}
                        type="button"
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset className={styles.preferenceGroup}>
                  <legend className={styles.preferenceLabel}>Densidad</legend>
                  <div className={styles.segmentGroup}>
                    {densityOptions.map((option) => (
                      <button
                        aria-pressed={density === option.value}
                        className={styles.segmentOption}
                        key={option.value}
                        onClick={() => onDensityChange(option.value)}
                        type="button"
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>
            }
            label="Preferencias del catálogo"
            onOpenChange={setPreferencesOpen}
            open={preferencesOpen}
          >
            <Button appearance="outlined" size="sm" variant="default">
              Preferencias
            </Button>
          </Popover>
        </div>
      </div>
    </header>
  )
}
