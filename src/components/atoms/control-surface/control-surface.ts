import styles from '@/components/atoms/control-surface/control-surface.module.css'

export type ControlSurface = 'onBackground' | 'onSurface' | 'onTinted'

const classBySurface: Record<ControlSurface, string> = {
  onBackground: styles.onBackground,
  onSurface: styles.onSurface,
  onTinted: styles.onTinted,
}

export function controlSurfaceClassName(
  surface: ControlSurface | undefined,
): string | undefined {
  return surface ? classBySurface[surface] : undefined
}
