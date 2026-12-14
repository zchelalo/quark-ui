export type ThemePreference = 'light' | 'dark' | 'system'
export type BrandPreference = 'base' | 'clinical' | 'editorial'
export type DensityPreference = 'comfortable' | 'compact'

export const THEME_STORAGE_KEY = 'quark-ui:theme'
export const BRAND_STORAGE_KEY = 'quark-ui:brand'
export const DENSITY_STORAGE_KEY = 'quark-ui:density'

export const themeOptions: { label: string; value: ThemePreference }[] = [
  { label: 'Claro', value: 'light' },
  { label: 'Oscuro', value: 'dark' },
  { label: 'Sistema', value: 'system' },
]

export const brandOptions: { label: string; value: BrandPreference }[] = [
  { label: 'Base', value: 'base' },
  { label: 'Clínica', value: 'clinical' },
  { label: 'Editorial', value: 'editorial' },
]

export const densityOptions: { label: string; value: DensityPreference }[] = [
  { label: 'Cómoda', value: 'comfortable' },
  { label: 'Compacta', value: 'compact' },
]

export function readStoredTheme(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      return stored
    }
  } catch {
    // Storage can be unavailable in private or embedded contexts.
  }
  return 'system'
}

export function readStoredBrand(): BrandPreference {
  try {
    const stored = window.localStorage.getItem(BRAND_STORAGE_KEY)
    if (stored === 'base' || stored === 'clinical' || stored === 'editorial') {
      return stored
    }
  } catch {
    // Brand persistence is a progressive enhancement.
  }
  return 'base'
}

export function readStoredDensity(): DensityPreference {
  try {
    const stored = window.localStorage.getItem(DENSITY_STORAGE_KEY)
    if (stored === 'comfortable' || stored === 'compact') {
      return stored
    }
  } catch {
    // Density persistence is a progressive enhancement.
  }
  return 'comfortable'
}

export function resolveTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference !== 'system') {
    return preference
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}
