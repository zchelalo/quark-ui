import { FlexBox } from '@/components/atoms/flex-box'
import { Badge } from '@/components/molecules/badge'
import { Card } from '@/components/molecules/card'
import {
  type ComponentEntry,
  componentGroups,
  sharedUtilities,
  themeEntries,
} from './component-docs'
import styles from './component-index.module.css'

const layerLabels: Record<string, string> = {
  atoms: 'átomo',
  molecules: 'molécula',
  organisms: 'organismo',
}

function InstallBlock({ label, content }: { label: string; content: string }) {
  return (
    <div className={styles.block}>
      <span className={styles.label}>{label}</span>
      <pre className={styles.code}>
        <code>{content}</code>
      </pre>
    </div>
  )
}

function ComponentCard({ item }: { item: ComponentEntry }) {
  return (
    <article className={styles.anchor} id={`componente-${item.name}`}>
      <Card
        header={
          <FlexBox
            alignItems="center"
            gap={2}
            justifyContent="spaceBetween"
            wrap="wrap"
          >
            <h4 className={styles.title}>{item.exportName}</h4>
            <Badge variant="secondary">
              {layerLabels[item.layer] ?? item.layer}
            </Badge>
          </FlexBox>
        }
      >
        <div className={styles.body}>
          <p className={styles.description}>{item.description}</p>
          <InstallBlock content={item.command} label="Instalar" />
          {item.importPath ? (
            <div className={styles.block}>
              <span className={styles.label}>Importar</span>
              <code className={styles.importLine}>
                {`import { ${item.exportName} } from '${item.importPath}'`}
              </code>
            </div>
          ) : null}
          <details className={styles.details}>
            <summary>Props, variantes y dependencias</summary>
            <dl className={styles.definition}>
              <dt>Props</dt>
              <dd>{item.props.join(' · ')}</dd>
              <dt>Variantes</dt>
              <dd>{item.variants ?? 'Estándar'}</dd>
              <dt>Dependencias locales</dt>
              <dd>
                {item.localDependencies.length > 0
                  ? item.localDependencies.join(', ')
                  : 'Ninguna'}
              </dd>
              <dt>Dependencias npm</dt>
              <dd>
                {item.npmDependencies.length > 0
                  ? item.npmDependencies
                      .map((dependency) => dependency.name)
                      .join(', ')
                  : 'Ninguna'}
              </dd>
              <dt>Tokens</dt>
              <dd>{item.tokens ?? 'Tokens base del catálogo'}</dd>
              <dt>Notas</dt>
              <dd>{item.notes ?? 'Sin notas adicionales.'}</dd>
            </dl>
          </details>
          <a className={styles.demoLink} href={item.demo}>
            {item.demoLabel}
          </a>
        </div>
      </Card>
    </article>
  )
}

export function ComponentIndex() {
  return (
    <div className={styles.index}>
      {componentGroups.map((group) => (
        <section
          aria-labelledby={`grupo-${group.layer}`}
          className={styles.group}
          key={group.layer}
        >
          <h3 className={styles.groupTitle} id={`grupo-${group.layer}`}>
            {group.title}
          </h3>
          <div className={styles.grid}>
            {group.items.map((item) => (
              <ComponentCard item={item} key={item.name} />
            ))}
          </div>
        </section>
      ))}

      <section
        aria-labelledby="grupo-temas"
        className={styles.group}
        id="componente-temas"
      >
        <h3 className={styles.groupTitle} id="grupo-temas">
          Temas
        </h3>
        <div className={styles.grid}>
          {themeEntries.map((theme) => (
            <article
              className={styles.anchor}
              id={`componente-${theme.name}`}
              key={theme.name}
            >
              <Card header={<h4 className={styles.title}>{theme.title}</h4>}>
                <div className={styles.body}>
                  <p className={styles.description}>{theme.description}</p>
                  <InstallBlock content={theme.command} label="Instalar" />
                  <div className={styles.block}>
                    <span className={styles.label}>Importar</span>
                    <code className={styles.importLine}>
                      {`import '${theme.importPath}'`}
                    </code>
                  </div>
                </div>
              </Card>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="grupo-utilidades" className={styles.group}>
        <h3 className={styles.groupTitle} id="grupo-utilidades">
          Utilidades compartidas
        </h3>
        <p className={styles.utilityIntro}>
          Se instalan como dependencias de otros componentes y no se importan
          directamente en la aplicación.
        </p>
        <ul className={styles.utilityList}>
          {sharedUtilities.map((utility) => (
            <li key={utility}>{utility}</li>
          ))}
        </ul>
      </section>
    </div>
  )
}
