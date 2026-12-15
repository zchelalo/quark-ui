import styles from '@/catalog/catalog.module.css'
import { ComponentIndex } from '@/catalog/component-index'
import { cx } from '@/lib/cx'

export function CatalogComponents({ targetId }: { targetId: string | null }) {
  return (
    <section
      aria-labelledby="componentes-title"
      className={cx(styles.section, styles.viewIntro)}
      id="componentes"
    >
      <div className={styles.sectionHeading}>
        <p className={styles.eyebrow}>Catálogo</p>
        <h1 className={styles.sectionTitle} id="componentes-title">
          Todos los componentes
        </h1>
        <p className={styles.sectionLede}>
          Elige una pieza en el árbol para ver su ejemplo, el comando de
          instalación, el import local y su API con dependencias. La versión del
          comando sale del paquete publicado.
        </p>
      </div>
      <ComponentIndex targetId={targetId} />
    </section>
  )
}
