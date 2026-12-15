import { BrandPortals } from '@/catalog/brand-portals'
import styles from '@/catalog/catalog.module.css'
import { PUBLISHED_NPM_VERSION } from '@/catalog/published-items'
import { Link } from '@/components/atoms/link'
import { Text } from '@/components/atoms/text'
import { Title } from '@/components/atoms/title'
import { Card } from '@/components/molecules/card'
import { cx } from '@/lib/cx'
import cliPackage from '../../packages/cli/package.json'

export function CatalogInstall() {
  return (
    <>
      <section
        className={cx(styles.section, styles.viewIntro)}
        id="instalacion"
      >
        <div className={styles.sectionHeading}>
          <p className={styles.eyebrow}>Instalación</p>
          <h1 className={styles.sectionTitle}>Empieza en tu proyecto</h1>
          <p className={styles.sectionLede}>
            El CLI copia archivos fuente en tu aplicación.{' '}
            <code className={styles.inlineCode}>init --configure</code> prepara
            el alias y los tokens base en una app Vite.
          </p>
        </div>

        <div className={styles.installGrid}>
          <Card
            header={<span className={styles.panelTitle}>Primeros pasos</span>}
          >
            <div className={styles.fill}>
              <p className={styles.panelHint}>
                Instala el CLI desde npm. Los archivos se escriben en{' '}
                <code className={styles.inlineCode}>src/components</code>; la
                librería no se importa en tiempo de ejecución.
              </p>
              <pre className={styles.commands}>
                <code>{`npx ${cliPackage.name}@${PUBLISHED_NPM_VERSION} init --configure
npx ${cliPackage.name}@${PUBLISHED_NPM_VERSION} add card button
npx ${cliPackage.name}@${PUBLISHED_NPM_VERSION} add data-table`}</code>
              </pre>
              <ul className={styles.panelList}>
                <li>
                  Los comandos usan la versión publicada en npm:{' '}
                  {PUBLISHED_NPM_VERSION}.
                </li>
                <li>Los temas se instalan y se importan por separado.</li>
                <li>Una colisión bloquea toda la escritura.</li>
              </ul>
              <p className={cx(styles.panelHint, styles.installHint)}>
                Las piezas nuevas del catálogo indican cuándo aún no están
                disponibles en npm.{' '}
                <Link href="#componentes">Elige un componente</Link> y consulta
                su ficha.
              </p>
            </div>
          </Card>

          <Card
            header={<span className={styles.panelTitle}>Cómo funciona</span>}
          >
            <ol className={styles.stepsList}>
              <li>
                <strong>Instala el CLI.</strong> Ejecuta el comando con la
                versión publicada; no requiere configuración de build.
              </li>
              <li>
                <strong>Añade piezas.</strong> El registro resuelve las
                dependencias locales y copia TSX, CSS Modules y helpers.
              </li>
              <li>
                <strong>Edita con libertad.</strong> Una reinstalación detecta
                tus cambios y se detiene en lugar de sobrescribirlos.
              </li>
            </ol>
          </Card>
        </div>
      </section>

      <section className={styles.section} id="personalizacion">
        <div className={styles.sectionHeading}>
          <p className={styles.eyebrow}>Tokens</p>
          <h2 className={styles.sectionTitle}>Un tema, muchos ámbitos</h2>
          <p className={styles.sectionLede}>
            El modo se activa con{' '}
            <code className={styles.inlineCode}>data-theme</code> y la marca con{' '}
            <code className={styles.inlineCode}>data-brand</code>. Los temas son
            optativos y se importan después de los tokens base.
          </p>
        </div>

        <div className={styles.tokensGrid}>
          <Card
            header={
              <span className={styles.panelTitle}>Personalización local</span>
            }
          >
            <div className={styles.fill}>
              <p className={styles.panelHint}>
                Ajusta una variable en tu propio CSS. No necesitas volver a
                instalar nada.
              </p>
              <pre className={styles.commands}>
                <code>{`[data-brand='editorial'] {
  --color-primary: #be185d;
  --color-primary-action: #1a1917;
  --border-radius-md: 10px;
}`}</code>
              </pre>
            </div>
          </Card>

          <Card header={<span className={styles.panelTitle}>Tipografía</span>}>
            <div className={styles.typographyStack}>
              <Title
                typographySize="large"
                typographyWeight="bold"
                variant="h3"
              >
                Escala compartida
              </Title>
              <Text typographySize="normal">
                Texto normal para cuerpo y ayudas.
              </Text>
              <Text className={styles.mutedText} typographySize="small">
                Texto secundario con menos énfasis.
              </Text>
              <Link href="#ejemplos">Ir a los ejemplos</Link>
            </div>
          </Card>

          <Card
            header={
              <span className={styles.panelTitle}>Archivos instalados</span>
            }
          >
            <div className={styles.fill}>
              <ul className={styles.fileList}>
                <li>
                  <code>atoms/button</code>
                  <span>TSX + CSS Module</span>
                </li>
                <li>
                  <code>atoms/flex-box</code>
                  <span>Layout tipado</span>
                </li>
                <li>
                  <code>atoms/input-text</code>
                  <span>Iconos y contraseña</span>
                </li>
                <li>
                  <code>molecules/field</code>
                  <span>Etiqueta, ayuda y error</span>
                </li>
                <li>
                  <code>molecules/card</code>
                  <span>Composición</span>
                </li>
              </ul>
            </div>
          </Card>
        </div>

        <BrandPortals />
      </section>
    </>
  )
}
