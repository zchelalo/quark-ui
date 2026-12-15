import { useOverlayLayer } from '@/lib/overlay-layer-context'

export function usePortalTarget(
  portalContainer?: HTMLElement | null,
): HTMLElement | null {
  const overlayTarget = useOverlayLayer(portalContainer)
  return (
    overlayTarget ?? (typeof document === 'undefined' ? null : document.body)
  )
}
