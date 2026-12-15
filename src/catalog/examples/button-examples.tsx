import styles from '@/catalog/catalog.module.css'
import { ExampleCardHeader } from '@/catalog/examples/example-card-header'
import { Button, type ButtonSize } from '@/components/atoms/button'
import { FlexBox } from '@/components/atoms/flex-box'
import { Card } from '@/components/molecules/card'

const filledVariants = [
  { label: 'Primario', variant: 'primary' },
  { label: 'Secundario', variant: 'secondary' },
  { label: 'Neutro', variant: 'default' },
  { label: 'Peligro', variant: 'danger' },
  { label: 'Éxito', variant: 'success' },
  { label: 'Aviso', variant: 'warning' },
  { label: 'Fantasma', variant: 'ghost' },
] as const

const sizes: ButtonSize[] = ['sm', 'md', 'lg']

export function ButtonExamplesSection() {
  return (
    <section className={styles.section} id="acciones">
      <div className={styles.sectionHeading}>
        <p className={styles.eyebrow}>Átomos · Acciones</p>
        <h2 className={styles.sectionTitle}>Button</h2>
        <p className={styles.sectionLede}>
          Siete variantes, dos apariencias y tres tamaños. Conserva{' '}
          <code className={styles.inlineCode}>type=&quot;button&quot;</code> por
          defecto, reenvía el ref y acepta cualquier atributo nativo.
        </p>
      </div>

      <Card
        id="ejemplo-button"
        header={
          <ExampleCardHeader
            hint="La acción principal y el foco usan tokens distintos."
            meta={<code className={styles.inlineCode}>appearance</code>}
            title="Variantes y apariencias"
          />
        }
      >
        <FlexBox
          className={styles.fill}
          direction="column"
          gap={6}
          alignItems="stretch"
        >
          <div>
            <p className={styles.groupLabel}>Rellenos</p>
            <div className={styles.buttonRow}>
              {filledVariants.map((item) => (
                <Button key={item.variant} variant={item.variant}>
                  {item.label}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <p className={styles.groupLabel}>Contorneados</p>
            <div className={styles.buttonRow}>
              {filledVariants.map((item) => (
                <Button
                  appearance="outlined"
                  key={item.variant}
                  variant={item.variant}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <p className={styles.groupLabel}>Tamaños</p>
            <FlexBox alignItems="center" gap={3} wrap="wrap">
              {sizes.map((size) => (
                <Button key={size} size={size}>
                  {size}
                </Button>
              ))}
              <Button disabled size="md">
                Deshabilitado
              </Button>
            </FlexBox>
          </div>

          <div>
            <p className={styles.groupLabel}>Realce opcional</p>
            <FlexBox alignItems="center" gap={3} wrap="wrap">
              <Button scaleOnHover>Realce con escala</Button>
              <Button variant="secondary">Vecino estable</Button>
            </FlexBox>
            <p className={styles.cardHint}>
              La prop <code className={styles.inlineCode}>scaleOnHover</code>{' '}
              crece un 3 % sin mover el contenido.
            </p>
          </div>

          <div>
            <p className={styles.groupLabel}>Ancho completo</p>
            <Button fullWidth size="lg">
              Continuar
            </Button>
          </div>
        </FlexBox>
      </Card>
    </section>
  )
}
