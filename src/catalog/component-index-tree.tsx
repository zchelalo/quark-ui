import { type MouseEvent, type ReactNode, useState } from 'react'
import {
  componentGroups,
  sharedUtilities,
  themeEntries,
} from '@/catalog/component-docs'
import styles from '@/catalog/component-index.module.css'

function handleTreeLinkClick(event: MouseEvent<HTMLAnchorElement>) {
  event.currentTarget
    .closest('details[data-mobile-picker]')
    ?.removeAttribute('open')
}

function TreeGroup({
  children,
  count,
  title,
}: {
  children: ReactNode
  count: number
  title: string
}) {
  const [open, setOpen] = useState(true)

  return (
    <details
      className={styles.treeGroup}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      open={open}
    >
      <summary className={styles.treeSummary}>
        <span>{title}</span>
        <span className={styles.treeCount}>{count}</span>
      </summary>
      <ul className={styles.treeList}>{children}</ul>
    </details>
  )
}

export function ComponentTree({ selectedName }: { selectedName: string }) {
  return (
    <nav aria-label="Índice de componentes" className={styles.treeNav}>
      {componentGroups.map((group) => (
        <TreeGroup
          count={group.items.length}
          key={group.layer}
          title={group.title}
        >
          {group.items.map((item) => {
            const selected = item.name === selectedName
            return (
              <li key={item.name}>
                <a
                  aria-current={selected ? 'true' : undefined}
                  className={styles.treeLink}
                  href={`#componente-${item.name}`}
                  onClick={handleTreeLinkClick}
                >
                  {item.exportName}
                </a>
              </li>
            )
          })}
        </TreeGroup>
      ))}

      <TreeGroup count={themeEntries.length} title="Temas">
        {themeEntries.map((theme) => {
          const selected = theme.name === selectedName
          return (
            <li key={theme.name}>
              <a
                aria-current={selected ? 'true' : undefined}
                className={styles.treeLink}
                href={`#componente-${theme.name}`}
                onClick={handleTreeLinkClick}
              >
                {theme.title}
              </a>
            </li>
          )
        })}
      </TreeGroup>

      <div className={styles.utilities}>
        <p className={styles.utilitiesTitle}>Utilidades compartidas</p>
        <ul className={styles.utilityList}>
          {sharedUtilities.map((utility) => (
            <li key={utility}>{utility}</li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
