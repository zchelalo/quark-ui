import type { ComponentType } from 'react'
import { atomPreviews } from '@/catalog/component-previews/atoms'
import { moleculePreviews } from '@/catalog/component-previews/molecules'
import { overlayPreviews } from '@/catalog/component-previews/molecules-overlays'
import { organismPreviews } from '@/catalog/component-previews/organisms'
import { templatePreviews } from '@/catalog/component-previews/templates'

const componentPreviews: Record<string, ComponentType> = {
  ...atomPreviews,
  ...moleculePreviews,
  ...overlayPreviews,
  ...organismPreviews,
  ...templatePreviews,
}

export function hasComponentPreview(name: string): boolean {
  return componentPreviews[name] !== undefined
}

export function ComponentPreview({ name }: { name: string }) {
  const Preview = componentPreviews[name]
  if (Preview === undefined) {
    return <p>Sin ejemplo disponible para este componente.</p>
  }
  return <Preview />
}
