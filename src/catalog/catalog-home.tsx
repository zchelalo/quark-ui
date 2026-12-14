import { type FormEvent, useState } from 'react'
import styles from '@/catalog/catalog.module.css'
import { componentEntries } from '@/catalog/component-docs'
import { Button } from '@/components/atoms/button'
import { FlexBox } from '@/components/atoms/flex-box'
import { InputText } from '@/components/atoms/input-text'
import { Link } from '@/components/atoms/link'
import { Badge } from '@/components/molecules/badge'
import { Card } from '@/components/molecules/card'
import { Field } from '@/components/molecules/field'
import { Select } from '@/components/molecules/select'

const stageOptions = [
  { label: 'Idea', value: 'idea' },
  { label: 'Prototipo', value: 'prototype' },
  { label: 'Producto', value: 'product' },
]

function HomeDemo() {
  const [name, setName] = useState('')
  const [stage, setStage] = useState('prototype')
  const [result, setResult] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const project = name.trim()
    const stageLabel =
      stageOptions.find((option) => option.value === stage)?.label ?? stage
    setResult(
      project
        ? `Proyecto listo: ${project} · ${stageLabel}.`
        : 'Escribe un nombre para probar la demo.',
    )
  }

  return (
    <Card
      header={
        <FlexBox
          alignItems="center"
          className={styles.fill}
          justifyContent="spaceBetween"
          wrap="wrap"
        >
          <div>
            <h2 className={styles.cardTitle}>Prueba los controles</h2>
            <p className={styles.cardHint}>
              Una demostración breve con componentes reales.
            </p>
          </div>
          <Badge variant="primary">Demo</Badge>
        </FlexBox>
      }
    >
      <form className={styles.fill} onSubmit={handleSubmit}>
        <FlexBox alignItems="stretch" direction="column" gap={4}>
          <Field
            description="Solo se usa en esta demostración."
            id="home-project"
            label="Nombre del proyecto"
          >
            <InputText
              autoComplete="off"
              onChange={(event) => setName(event.target.value)}
              placeholder="Mi aplicación"
              value={name}
            />
          </Field>

          <Field id="home-stage" label="Etapa">
            <Select onChange={setStage} options={stageOptions} value={stage} />
          </Field>

          <FlexBox alignItems="center" gap={3} wrap="wrap">
            <Button type="submit">Probar componentes</Button>
            <p aria-live="polite" className={styles.inlineStatus} role="status">
              {result ?? 'Completa el nombre y pulsa el botón.'}
            </p>
          </FlexBox>
        </FlexBox>
      </form>
    </Card>
  )
}

export function CatalogHome() {
  return (
    <section className={styles.hero} id="inicio">
      <div>
        <p className={styles.eyebrow}>Componentes para React</p>
        <h1 className={styles.displayTitle}>
          Componentes que viven en tu proyecto.
        </h1>
        <p className={styles.lede}>
          Copia componentes accesibles a tu aplicación, con CSS Modules y tokens
          compartidos. El código queda en tu repositorio: sin capa de ejecución
          ni dependencias ocultas.
        </p>
        <div className={styles.heroActions}>
          <Link
            className={styles.primaryLink}
            href="#ejemplos"
            underlined={false}
          >
            Ver ejemplos
          </Link>
          <Link href="#componentes" underlined>
            Explorar los {componentEntries.length} componentes
          </Link>
        </div>
      </div>

      <HomeDemo />
    </section>
  )
}
