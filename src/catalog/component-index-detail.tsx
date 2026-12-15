import type { ComponentEntry, ThemeEntry } from '@/catalog/component-docs'
import styles from '@/catalog/component-index.module.css'
import { ComponentPreview } from '@/catalog/component-previews'
import { ThemePreview } from '@/catalog/component-previews/themes'
import { Badge } from '@/components/molecules/badge'

const layerLabels: Record<string, string> = {
  atoms: 'átomo',
  molecules: 'molécula',
  organisms: 'organismo',
  templates: 'plantilla',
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

export function ComponentDetail({ item }: { item: ComponentEntry }) {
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

export function ThemeDetail({ item }: { item: ThemeEntry }) {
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
