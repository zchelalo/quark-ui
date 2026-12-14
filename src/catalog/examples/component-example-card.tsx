import styles from '@/catalog/catalog.module.css'
import { ComponentPreview } from '@/catalog/component-previews'
import { ExampleCardHeader } from '@/catalog/examples/example-card-header'
import { Badge } from '@/components/molecules/badge'
import { Card } from '@/components/molecules/card'

interface ComponentExampleCardProps {
  hint: string
  name: string
  title: string
}

export function ComponentExampleCard({
  hint,
  name,
  title,
}: ComponentExampleCardProps) {
  return (
    <Card
      id={`ejemplo-${name}`}
      header={
        <ExampleCardHeader
          hint={hint}
          meta={<Badge variant="secondary">Ejemplo</Badge>}
          title={title}
        />
      }
    >
      <div className={styles.fill}>
        <ComponentPreview name={name} />
      </div>
    </Card>
  )
}
