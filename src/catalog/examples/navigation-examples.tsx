import styles from '@/catalog/catalog.module.css'
import { ExampleCardHeader } from '@/catalog/examples/example-card-header'
import { Badge } from '@/components/molecules/badge'
import { Breadcrumbs } from '@/components/molecules/breadcrumbs'
import { Card } from '@/components/molecules/card'

export function NavigationExamplesSection() {
  return (
    <section className={styles.section} id="navegacion">
      <div className={styles.sectionHeading}>
        <p className={styles.eyebrow}>Moléculas · Navigation</p>
        <h2 className={styles.sectionTitle}>Breadcrumbs</h2>
        <p className={styles.sectionLede}>
          La ruta usa enlaces reales, separadores decorativos y{' '}
          <code className={styles.inlineCode}>aria-current</code> en la página
          actual.
        </p>
      </div>

      <div className={styles.demoGrid}>
        <Card
          id="ejemplo-breadcrumbs"
          header={
            <ExampleCardHeader
              hint="Enlaces y página actual"
              meta={<Badge variant="secondary">Breadcrumbs</Badge>}
              title="Ruta de navegación"
            />
          }
        >
          <Breadcrumbs
            items={[
              { href: '#inicio', label: 'Inicio' },
              { href: '#componentes', label: 'Componentes' },
              { href: '#navegacion', label: 'Navegación' },
              { label: 'Breadcrumbs' },
            ]}
          />
        </Card>
      </div>
    </section>
  )
}
