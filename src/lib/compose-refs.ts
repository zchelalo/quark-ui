import { type Ref, type RefCallback, useCallback } from 'react'

function setRef<T>(ref: Ref<T> | undefined, node: T | null): () => void {
  if (!ref) {
    return () => undefined
  }

  if (typeof ref === 'function') {
    const cleanup = ref(node)
    if (typeof cleanup === 'function') {
      return cleanup
    }
    return () => ref(null)
  }

  ref.current = node
  return () => {
    ref.current = null
  }
}

export function useComposedRef<T>(
  internalRef: Ref<T> | undefined,
  forwardedRef: Ref<T> | undefined,
): RefCallback<T> {
  return useCallback(
    (node: T | null) => {
      const cleanups = [internalRef, forwardedRef].map((ref) =>
        setRef(ref, node),
      )

      return () => {
        for (const cleanup of cleanups) {
          cleanup()
        }
      }
    },
    [internalRef, forwardedRef],
  )
}
