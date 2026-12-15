import cliPackage from '../../packages/cli/package.json'

export const PUBLISHED_NPM_VERSION = '0.3.0'

const publishedItems = new Set([
  'accordion',
  'action-menu',
  'alert',
  'auth-layout',
  'autocomplete-input',
  'avatar',
  'badge',
  'box',
  'breadcrumbs',
  'button',
  'card',
  'checkbox',
  'control-surface',
  'dashboard-layout',
  'data-table',
  'date-picker',
  'date-range-picker',
  'dialog',
  'empty-state',
  'field',
  'file-input',
  'flex-box',
  'floating-panel',
  'icon-button',
  'input-password',
  'input-text',
  'label',
  'link',
  'multi-select',
  'otp-input',
  'overlay-layer',
  'paginator',
  'popover',
  'radio-group',
  'select',
  'separator',
  'sidebar',
  'skeleton',
  'spinner',
  'status-indicator',
  'switch',
  'tabs',
  'text',
  'text-area',
  'theme-clinical',
  'theme-editorial',
  'title',
  'toast',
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
