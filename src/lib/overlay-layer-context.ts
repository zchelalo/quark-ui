import { createContext, useContext } from 'react'

export const OverlayLayerContext = createContext<HTMLElement | null>(null)

/**
 * Returns the explicit portal target or the nearest dialog overlay host.
 * Keeping the default in a context avoids coupling Select and Tooltip to the
 * Dialog implementation.
 */
export function useOverlayLayer(
  override?: HTMLElement | null,
): HTMLElement | null {
  const context = useContext(OverlayLayerContext)
  return override ?? context
}
