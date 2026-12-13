import { describe, expect, it } from 'vitest'
import { diagnoseTypography } from './typography.js'

const CANONICAL = `.fontSizeSm {
  font-size: var(--font-size-sm);
}

.fontSizeLg {
  font-size: var(--font-size-lg);
}
`

describe('diagnoseTypography', () => {
  it('reports missing classes and properties', () => {
    const result = diagnoseTypography(
      CANONICAL,
      `.fontSizeSm {
  font-size: var(--font-size-sm);
}
`,
    )

    expect(result.missing).toEqual(['.fontSizeLg · font-size'])
    expect(result.customized).toEqual([])
  })

  it('keeps custom values out of the missing list', () => {
    const result = diagnoseTypography(
      CANONICAL,
      `.fontSizeSm {
  font-size: 14px;
}

.fontSizeLg {
  font-size: var(--font-size-lg);
}
`,
    )

    expect(result.missing).toEqual([])
    expect(result.customized).toEqual(['.fontSizeSm · font-size'])
  })

  it('reports a selector that is absent', () => {
    const result = diagnoseTypography(CANONICAL, '')
    expect(result.missing).toEqual([
      '.fontSizeLg · font-size',
      '.fontSizeSm · font-size',
    ])
  })
})
