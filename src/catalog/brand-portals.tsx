import { useState } from 'react'
import { Select } from '@/components/molecules/select'
import type { SelectOption } from '@/components/molecules/select/types'
import styles from './brand-portals.module.css'

const options: SelectOption[] = [
  { value: 'atlas', label: 'Atlas' },
  { value: 'bravo', label: 'Bravo' },
  { value: 'centauro', label: 'Centauro' },
]

interface BrandScopeProps {
  brand: 'clinical' | 'editorial'
  description: string
  title: string
}

function BrandScope({ brand, description, title }: BrandScopeProps) {
  const [host, setHost] = useState<HTMLDivElement | null>(null)

  return (
    <div className={styles.scope} data-brand={brand} data-theme="light">
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.description}>{description}</p>
      <div className={styles.clip}>
        <Select
          aria-label={`Proyecto en ${title}`}
          defaultValue="atlas"
          options={options}
          portalContainer={host}
        />
      </div>
      <div
        className={styles.portalHost}
        data-portal-brand={brand}
        ref={setHost}
      />
    </div>
  )
}

export function BrandPortals() {
  return (
    <div className={styles.brandPortals}>
      <div className={styles.heading}>
        <h3 className={styles.headingTitle}>Dos marcas en la misma página</h3>
        <p className={styles.description}>
          Cada panel aporta sus tokens con <code>data-brand</code>. El Select
          monta su lista en un host propio, fuera del recorte, para conservar
          marca, tema y ámbito de foco.
        </p>
      </div>
      <div className={styles.grid}>
        <BrandScope
          brand="clinical"
          description="Tokens clínicos, luz propia y su propia raíz de overlays."
          title="Clínica"
        />
        <BrandScope
          brand="editorial"
          description="Tokens editoriales, otro contraste y el mismo aislamiento."
          title="Editorial"
        />
      </div>
    </div>
  )
}
