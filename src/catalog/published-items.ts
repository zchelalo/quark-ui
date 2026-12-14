import cliPackage from '../../packages/cli/package.json'

export const PUBLISHED_NPM_VERSION = '0.2.2'

const publishedItems = new Set([
  'accordion',
  'badge',
  'box',
  'button',
  'card',
  'checkbox',
  'control-surface',
  'data-table',
  'dialog',
  'field',
  'flex-box',
  'floating-panel',
  'icon-button',
  'input-password',
  'input-text',
  'label',
  'link',
  'overlay-layer',
  'paginator',
  'select',
  'separator',
  'skeleton',
  'spinner',
  'text',
  'text-area',
  'theme-clinical',
  'theme-editorial',
  'title',
  'tooltip',
])

export function isPublishedItem(name: string): boolean {
  return publishedItems.has(name)
}

export function publishedInstallCommand(name: string): string | null {
  if (!publishedItems.has(name)) {
    return null
  }
  return `npx ${cliPackage.name}@${PUBLISHED_NPM_VERSION} add ${name}`
}
