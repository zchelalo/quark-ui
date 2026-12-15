import { useEffect, useState } from 'react'
import { componentEntries, themeEntries } from '@/catalog/component-docs'
import styles from '@/catalog/component-index.module.css'
import { ComponentDetail, ThemeDetail } from '@/catalog/component-index-detail'
import { ComponentTree } from '@/catalog/component-index-tree'

const componentByName = new Map(
  componentEntries.map((entry) => [entry.name, entry]),
)
const themeByName = new Map(themeEntries.map((theme) => [theme.name, theme]))

function itemNameFromTarget(targetId: string | null): string | null {
  if (!targetId?.startsWith('componente-')) {
    return null
  }
  const name = targetId.slice('componente-'.length)
  if (componentByName.has(name) || themeByName.has(name)) {
    return name
  }
  return null
}

export function ComponentIndex({ targetId }: { targetId: string | null }) {
  const targetName = itemNameFromTarget(targetId)
  const [lastSelectedName, setLastSelectedName] = useState(
    targetName ?? 'button',
  )

  useEffect(() => {
    if (targetName !== null) {
      setLastSelectedName(targetName)
    }
  }, [targetName])

  const requestedName = targetName ?? lastSelectedName
  const selectedComponent = componentByName.get(requestedName)
  const selectedTheme = themeByName.get(requestedName)
  const selectedName =
    selectedComponent?.name ?? selectedTheme?.name ?? 'button'
  const activeComponent =
    selectedComponent ?? componentByName.get('button') ?? null
  const activeTitle =
    selectedComponent?.exportName ?? selectedTheme?.title ?? 'Button'

  return (
    <div className={styles.index}>
      <aside className={styles.sidebar}>
        <p className={styles.sidebarTitle}>Explorar componentes</p>
        <ComponentTree selectedName={selectedName} />
      </aside>

      <details className={styles.mobilePicker} data-mobile-picker>
        <summary className={styles.mobileSummary}>
          <span className={styles.mobileSummaryLabel}>Elegir componente</span>
          <strong>{activeTitle}</strong>
        </summary>
        <div className={styles.mobileTree}>
          <ComponentTree selectedName={selectedName} />
        </div>
      </details>

      <article className={styles.detail} id={`componente-${selectedName}`}>
        {selectedComponent ? (
          <ComponentDetail item={selectedComponent} />
        ) : selectedTheme ? (
          <ThemeDetail item={selectedTheme} />
        ) : activeComponent ? (
          <ComponentDetail item={activeComponent} />
        ) : null}
      </article>
    </div>
  )
}
