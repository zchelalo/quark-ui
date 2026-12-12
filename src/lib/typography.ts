import { TYPOGRAPHY_CLASSNAMES, TypographyTypes } from '@/constants/typography'
import { cx } from '@/lib/cx'
import type { TypographyProps } from '@/types/typography'

export function typographyClassNames({
  typographyWeight = 'normal',
  typographySize = 'normal',
  typographyTextStyle = 'normal',
}: TypographyProps): string {
  return cx(
    TYPOGRAPHY_CLASSNAMES[TypographyTypes.Weight][typographyWeight],
    TYPOGRAPHY_CLASSNAMES[TypographyTypes.Size][typographySize],
    TYPOGRAPHY_CLASSNAMES[TypographyTypes.TextStyle][typographyTextStyle],
  )
}
