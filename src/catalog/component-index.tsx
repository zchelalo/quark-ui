import { type MouseEvent, type ReactNode, useEffect, useState } from 'react'
import { ComponentPreview } from '@/catalog/component-previews'
import { ThemePreview } from '@/catalog/component-previews/themes'
import { Badge } from '@/components/molecules/badge'
import {
  type ComponentEntry,
  componentEntries,
  componentGroups,
  sharedUtilities,
  type ThemeEntry,
  themeEntries,
} from './component-docs'
import styles from './component-index.module.css'

const layerLabels: Record<string, string> = {
  atoms: 'átomo',
  molecules: 'molécula',
  organisms: 'organismo',
  templates: 'plantilla',
}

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

function ComponentTree({ selectedName }: { selectedName: string }) {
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

function InstallBlock({ command }: { command: string | null }) {
  return (
    <div className={styles.block}>
      <span className={styles.label}>Instalar</span>
      {command !== null ? (
        <pre className={styles.code}>
          <code>{command}</code>
        </pre>
      ) : (
        <>
          <p className={styles.unavailableNote}>Aún no disponible en npm.</p>
          <p className={styles.unavailableHint}>
            El ejemplo y el import están listos; el comando aparecerá en la
            próxima publicación.
          </p>
        </>
      )}
    </div>
  )
}

function ComponentDetail({ item }: { item: ComponentEntry }) {
  return (
    <>
      <div className={styles.detailHeader}>
        <div className={styles.detailHeading}>
          <p className={styles.layer}>
            {layerLabels[item.layer] ?? item.layer}
          </p>
          <h3 className={styles.title}>{item.exportName}</h3>
          <p className={styles.description}>{item.description}</p>
        </div>
        <Badge variant="secondary">
          {layerLabels[item.layer] ?? item.layer}
        </Badge>
      </div>

      <section
        aria-labelledby="componente-ejemplo"
        className={styles.detailSection}
      >
        <h4 className={styles.sectionTitle} id="componente-ejemplo">
          Ejemplo
        </h4>
        <div className={styles.previewSurface}>
          <ComponentPreview name={item.name} />
        </div>
        <a className={styles.demoLink} href={item.demo}>
          {item.demoLabel}
        </a>
      </section>

      <section
        aria-labelledby="componente-instalacion"
        className={styles.detailSection}
      >
        <h4 className={styles.sectionTitle} id="componente-instalacion">
          Instalación e import
        </h4>
        <div className={styles.blocks}>
          <InstallBlock command={item.command} />
          {item.importPath ? (
            <div className={styles.block}>
              <span className={styles.label}>Importar</span>
              <code className={styles.importLine}>
                {`import { ${item.exportName} } from '${item.importPath}'`}
              </code>
            </div>
          ) : null}
        </div>
        {item.installNote ? (
          <p className={styles.installNote}>{item.installNote}</p>
        ) : null}
      </section>

      <section
        aria-labelledby="componente-api"
        className={styles.detailSection}
      >
        <h4 className={styles.sectionTitle} id="componente-api">
          API y dependencias
        </h4>
        <div className={styles.apiGrid}>
          <div className={styles.apiGroup}>
            <h5 className={styles.apiGroupTitle}>Configuración</h5>
            <div className={styles.block}>
              <span className={styles.label}>Props</span>
              <ul className={styles.propList}>
                {item.props.map((prop) => (
                  <li key={prop}>
                    <code>{prop}</code>
                  </li>
                ))}
              </ul>
            </div>
            <div className={styles.block}>
              <span className={styles.label}>Variantes</span>
              <p className={styles.valueText}>{item.variants ?? 'Estándar'}</p>
            </div>
          </div>

          <div className={styles.apiGroup}>
            <h5 className={styles.apiGroupTitle}>Dependencias</h5>
            <div className={styles.block}>
              <span className={styles.label}>Locales</span>
              {item.localDependencies.length > 0 ? (
                <ul className={styles.dependencyList}>
                  {item.localDependencies.map((dependency) => (
                    <li key={dependency}>
                      <code>{dependency}</code>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.noneValue}>Ninguna</p>
              )}
            </div>
            <div className={styles.block}>
              <span className={styles.label}>npm</span>
              {item.npmDependencies.length > 0 ? (
                <ul className={styles.dependencyList}>
                  {item.npmDependencies.map((dependency) => (
                    <li key={dependency.name}>
                      <code>{dependency.name}</code>
                      <span className={styles.version}>
                        {dependency.version}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.noneValue}>Ninguna</p>
              )}
            </div>
          </div>

          <div className={styles.apiGroup}>
            <h5 className={styles.apiGroupTitle}>Personalización</h5>
            <div className={styles.block}>
              <span className={styles.label}>Tokens</span>
              <ul className={styles.tokenList}>
                {(item.tokens ?? 'Tokens base del catálogo')
                  .split(',')
                  .map((token) => token.trim())
                  .filter(Boolean)
                  .map((token) => (
                    <li key={token}>
                      <code>{token}</code>
                    </li>
                  ))}
              </ul>
            </div>
            <div className={styles.block}>
              <span className={styles.label}>Notas</span>
              <p className={styles.notesText}>
                {item.notes ?? 'Sin notas adicionales.'}
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

function ThemeDetail({ item }: { item: ThemeEntry }) {
  const theme = item.name === 'theme-editorial' ? 'editorial' : 'clinical'

  return (
    <>
      <div className={styles.detailHeader}>
        <div className={styles.detailHeading}>
          <p className={styles.layer}>Tema opcional</p>
          <h3 className={styles.title}>{item.title}</h3>
          <p className={styles.description}>{item.description}</p>
        </div>
        <Badge variant="secondary">Tema</Badge>
      </div>

      <section
        aria-labelledby="componente-ejemplo"
        className={styles.detailSection}
      >
        <h4 className={styles.sectionTitle} id="componente-ejemplo">
          Ejemplo
        </h4>
        <div className={styles.previewSurface}>
          <ThemePreview theme={theme} />
        </div>
        <a className={styles.demoLink} href="#personalizacion">
          Ver personalización
        </a>
      </section>

      <section
        aria-labelledby="componente-instalacion"
        className={styles.detailSection}
      >
        <h4 className={styles.sectionTitle} id="componente-instalacion">
          Instalación e import
        </h4>
        <div className={styles.blocks}>
          <InstallBlock command={item.command} />
          <div className={styles.block}>
            <span className={styles.label}>Importar</span>
            <code className={styles.importLine}>
              {`import '${item.importPath}'`}
            </code>
          </div>
        </div>
      </section>
    </>
  )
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
