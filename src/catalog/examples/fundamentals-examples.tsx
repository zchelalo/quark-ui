import styles from '@/catalog/catalog.module.css'
import { ComponentExampleCard } from '@/catalog/examples/component-example-card'

const fundamentals = [
  {
    name: 'box',
    title: 'Box',
    hint: 'Contenedor semántico y superficie de control.',
  },
  {
    name: 'flex-box',
    title: 'FlexBox',
    hint: 'Distribución flexible tipada con gap y wrap.',
  },
  {
    name: 'text',
    title: 'Text',
    hint: 'Escala tipográfica y elemento semántico configurable.',
  },
  {
    name: 'title',
    title: 'Title',
    hint: 'Encabezados con jerarquía independiente del tamaño.',
  },
  {
    name: 'label',
    title: 'Label',
    hint: 'Etiqueta asociada a un control mediante htmlFor.',
  },
  {
    name: 'link',
    title: 'Link',
    hint: 'Ancla real compatible con el router de la aplicación.',
  },
  {
    name: 'separator',
    title: 'Separator',
    hint: 'Separador visual horizontal o vertical.',
  },
]

export function FundamentalsExamplesSection() {
  return (
    <section className={styles.section} id="fundamentos">
      <div className={styles.sectionHeading}>
        <p className={styles.eyebrow}>Átomos · Base</p>
        <h2 className={styles.sectionTitle}>Fundamentos</h2>
        <p className={styles.sectionLede}>
          Piezas base para construir composición, tipografía y estructura sin
          depender de estilos globales.
        </p>
      </div>

      <div className={styles.demoGrid}>
        {fundamentals.map((item) => (
          <ComponentExampleCard
            hint={item.hint}
            key={item.name}
            name={item.name}
            title={item.title}
          />
        ))}
      </div>
    </section>
  )
}
