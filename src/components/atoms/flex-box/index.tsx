import { forwardRef } from 'react'
import { Box, type BoxProps } from '@/components/atoms/box'
import styles from '@/components/atoms/flex-box/flex-box.module.css'
import { cx } from '@/lib/cx'

export type FlexDirection = 'row' | 'column'
export type FlexAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline'
export type FlexJustify =
  'start' | 'center' | 'end' | 'spaceBetween' | 'spaceAround' | 'spaceEvenly'
export type FlexWrap = 'nowrap' | 'wrap' | 'wrapReverse'
export type Space = 0 | 1 | 2 | 3 | 4 | 6 | 8 | 10 | 12 | 16

export interface FlexBoxProps extends BoxProps {
  direction?: FlexDirection
  alignItems?: FlexAlign
  justifyContent?: FlexJustify
  wrap?: FlexWrap
  gap?: Space
  padding?: Space
  margin?: Space
}

const directionClasses: Record<FlexDirection, string> = {
  row: styles.directionRow,
  column: styles.directionColumn,
}

const alignClasses: Record<FlexAlign, string> = {
  start: styles.alignStart,
  center: styles.alignCenter,
  end: styles.alignEnd,
  stretch: styles.alignStretch,
  baseline: styles.alignBaseline,
}

const justifyClasses: Record<FlexJustify, string> = {
  start: styles.justifyStart,
  center: styles.justifyCenter,
  end: styles.justifyEnd,
  spaceBetween: styles.justifySpaceBetween,
  spaceAround: styles.justifySpaceAround,
  spaceEvenly: styles.justifySpaceEvenly,
}

const wrapClasses: Record<FlexWrap, string> = {
  nowrap: styles.wrapNowrap,
  wrap: styles.wrapWrap,
  wrapReverse: styles.wrapReverse,
}

const gapClasses: Record<Space, string> = {
  0: styles.gap0,
  1: styles.gap1,
  2: styles.gap2,
  3: styles.gap3,
  4: styles.gap4,
  6: styles.gap6,
  8: styles.gap8,
  10: styles.gap10,
  12: styles.gap12,
  16: styles.gap16,
}

const paddingClasses: Record<Space, string> = {
  0: styles.padding0,
  1: styles.padding1,
  2: styles.padding2,
  3: styles.padding3,
  4: styles.padding4,
  6: styles.padding6,
  8: styles.padding8,
  10: styles.padding10,
  12: styles.padding12,
  16: styles.padding16,
}

const marginClasses: Record<Space, string> = {
  0: styles.margin0,
  1: styles.margin1,
  2: styles.margin2,
  3: styles.margin3,
  4: styles.margin4,
  6: styles.margin6,
  8: styles.margin8,
  10: styles.margin10,
  12: styles.margin12,
  16: styles.margin16,
}

export const FlexBox = forwardRef<HTMLElement, FlexBoxProps>(function FlexBox(
  {
    variant = 'div',
    direction = 'row',
    alignItems = 'start',
    justifyContent = 'start',
    wrap = 'nowrap',
    gap,
    padding,
    margin,
    className,
    ...props
  },
  ref,
) {
  return (
    <Box
      {...props}
      ref={ref}
      variant={variant}
      className={cx(
        styles.root,
        directionClasses[direction],
        alignClasses[alignItems],
        justifyClasses[justifyContent],
        wrapClasses[wrap],
        gap === undefined ? undefined : gapClasses[gap],
        padding === undefined ? undefined : paddingClasses[padding],
        margin === undefined ? undefined : marginClasses[margin],
        className,
      )}
    />
  )
})
