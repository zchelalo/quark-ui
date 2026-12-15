import styles from '@/catalog/catalog.module.css'
import { ButtonExamplesSection } from '@/catalog/examples/button-examples'
import { CompositionExamplesSection } from '@/catalog/examples/composition-examples'
import { DataExamplesSection } from '@/catalog/examples/data-examples'
import { FormExamplesSection } from '@/catalog/examples/form-examples'
import { FundamentalsExamplesSection } from '@/catalog/examples/fundamentals-examples'
import { InteractionExamplesSection } from '@/catalog/examples/interaction-examples'
import { LayoutExamplesSection } from '@/catalog/examples/layout-examples'
import { NavigationExamplesSection } from '@/catalog/examples/navigation-examples'
import { Link } from '@/components/atoms/link'
import { cx } from '@/lib/cx'

const exampleCategories = [
  { href: '#fundamentos', label: 'Fundamentos' },
  { href: '#acciones', label: 'Button' },
  { href: '#formularios', label: 'Formularios' },
  { href: '#interacciones', label: 'Interacciones' },
  { href: '#navegacion', label: 'Navegación' },
  { href: '#composicion', label: 'Composición' },
  { href: '#datos', label: 'Datos' },
  { href: '#layouts', label: 'Estructura' },
]

export function CatalogExamples() {
  return (
    <>
      <section
        aria-labelledby="ejemplos-title"
        className={cx(styles.section, styles.viewIntro)}
        id="ejemplos"
      >
        <div className={styles.sectionHeading}>
          <p className={styles.eyebrow}>Ejemplos interactivos</p>
          <h1 className={styles.sectionTitle} id="ejemplos-title">
            Prueba cada componente
          </h1>
          <p className={styles.sectionLede}>
            Demos reales de interacción, formularios y datos. Usa el índice para
            ir directo a una categoría o explora en orden.
          </p>
        </div>
        <nav
          aria-label="Categorías de ejemplos"
          className={styles.exampleIndex}
        >
          {exampleCategories.map((category) => (
            <Link
              href={category.href}
              key={category.href}
              typographySize="small"
              underlined={false}
            >
              {category.label}
            </Link>
          ))}
        </nav>
      </section>

      <FundamentalsExamplesSection />
      <ButtonExamplesSection />
      <FormExamplesSection />
      <InteractionExamplesSection />
      <NavigationExamplesSection />
      <CompositionExamplesSection />
      <DataExamplesSection />
      <LayoutExamplesSection />
    </>
  )
}
