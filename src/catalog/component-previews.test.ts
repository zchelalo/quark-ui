// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { componentEntries } from '@/catalog/component-docs'
import { hasComponentPreview } from '@/catalog/component-previews'

describe('vistas previas de componentes', () => {
  it('ofrece un ejemplo para cada componente público', () => {
    const missing = componentEntries
      .map((entry) => entry.name)
      .filter((name) => !hasComponentPreview(name))

    expect(missing).toEqual([])
  })
})
