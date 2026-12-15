import styles from '@/catalog/catalog.module.css'
import { ComponentExampleCard } from '@/catalog/examples/component-example-card'
import { ExampleCardHeader } from '@/catalog/examples/example-card-header'
import {
  AutocompleteExample,
  DatePickerExample,
  DateRangePickerExample,
  FileInputExample,
  HookFormExample,
  OtpInputExample,
} from '@/catalog/examples/form-stateful-examples'
import { ProfileFormCard } from '@/catalog/examples/profile-form'
import { FlexBox } from '@/components/atoms/flex-box'
import { Badge } from '@/components/molecules/badge'
import { Card } from '@/components/molecules/card'
import { MultiSelect } from '@/components/molecules/multi-select'
import { RadioGroup, RadioGroupItem } from '@/components/molecules/radio-group'
import { Switch } from '@/components/molecules/switch'

export function FormExamplesSection() {
  return (
    <section className={styles.section} id="formularios">
      <div className={styles.sectionHeading}>
        <p className={styles.eyebrow}>Moléculas · Formularios</p>
        <h2 className={styles.sectionTitle}>Formularios accesibles</h2>
        <p className={styles.sectionLede}>
          Field conecta etiqueta, ayuda, error y control. Los tamaños se
          comparten con Button y la contraseña conserva el valor al cambiar de
          visibilidad.
        </p>
      </div>

      <div className={styles.demoGrid}>
        <ProfileFormCard />

        <Card
          header={
            <ExampleCardHeader
              hint="register + Controller, solo en el sitio"
              meta={<code className={styles.inlineCode}>demo</code>}
              title="React Hook Form"
            />
          }
        >
          <HookFormExample />
        </Card>

        <Card
          id="ejemplo-radio-group"
          header={
            <ExampleCardHeader
              hint="Radios nativos y descripciones"
              meta={<Badge variant="secondary">Elección</Badge>}
              title="RadioGroup"
            />
          }
        >
          <RadioGroup defaultValue="monthly" label="Plan de facturación">
            <RadioGroupItem
              description="Facturación mes a mes."
              label="Mensual"
              value="monthly"
            />
            <RadioGroupItem
              description="Dos meses de regalo."
              label="Anual"
              value="yearly"
            />
            <RadioGroupItem disabled label="Empresa" value="enterprise" />
          </RadioGroup>
        </Card>

        <Card
          id="ejemplo-switch"
          header={
            <ExampleCardHeader
              hint="Estado inmediato y descripción"
              meta={<Badge variant="success">Interruptor</Badge>}
              title="Switch"
            />
          }
        >
          <FlexBox alignItems="stretch" direction="column" gap={4}>
            <Switch
              defaultChecked
              description="Incluye el resumen de la actividad."
              label="Resumen semanal"
            />
            <Switch
              description="Reduce el espaciado del catálogo."
              label="Modo compacto de la demo"
            />
            <Switch disabled label="Avisos deshabilitados" />
          </FlexBox>
        </Card>

        <Card
          id="ejemplo-multi-select"
          header={
            <ExampleCardHeader
              hint="Etiquetas y búsqueda local"
              meta={<Badge variant="primary">Selección múltiple</Badge>}
              title="MultiSelect"
            />
          }
        >
          <MultiSelect
            defaultValue={['design', 'frontend']}
            label="Habilidades"
            options={[
              { label: 'Diseño', value: 'design' },
              { label: 'Frontend', value: 'frontend' },
              {
                disabled: true,
                label: 'Datos (no disponible)',
                value: 'data',
              },
              { label: 'Producto', value: 'product' },
              { label: 'Calidad', value: 'quality' },
            ]}
            placeholder="Elige habilidades"
            searchMode="local"
          />
        </Card>

        <Card
          id="ejemplo-autocomplete-input"
          header={
            <ExampleCardHeader
              hint="Texto libre con sugerencias locales"
              meta={<Badge variant="secondary">Autocompletar</Badge>}
              title="AutocompleteInput"
            />
          }
        >
          <AutocompleteExample />
        </Card>

        <Card
          id="ejemplo-date-range-picker"
          header={
            <ExampleCardHeader
              hint="Inicio, fin, límites y encabezado"
              meta={<Badge variant="warning">Rango</Badge>}
              title="DateRangePicker"
            />
          }
        >
          <DateRangePickerExample />
        </Card>

        <Card
          id="ejemplo-date-picker"
          header={
            <ExampleCardHeader
              hint="Calendario, límites y encabezado"
              meta={<Badge variant="warning">Fecha</Badge>}
              title="DatePicker"
            />
          }
        >
          <DatePickerExample />
        </Card>

        <Card
          id="ejemplo-file-input"
          header={
            <ExampleCardHeader
              hint="Selección de archivos con lista y limpieza"
              meta={<Badge variant="secondary">Archivos</Badge>}
              title="FileInput"
            />
          }
        >
          <FileInputExample />
        </Card>

        <Card
          id="ejemplo-otp-input"
          header={
            <ExampleCardHeader
              hint="Código de un solo uso con autoavance"
              meta={<Badge variant="secondary">Código</Badge>}
              title="OtpInput"
            />
          }
        >
          <OtpInputExample />
        </Card>

        <ComponentExampleCard
          hint="Campo de texto nativo con tamaño de control e iconos."
          name="input-text"
          title="InputText"
        />
        <ComponentExampleCard
          hint="Contraseña con visibilidad alternable sin perder el valor."
          name="input-password"
          title="InputPassword"
        />
        <ComponentExampleCard
          hint="Área de texto con filas y crecimiento controlado."
          name="text-area"
          title="TextArea"
        />
        <ComponentExampleCard
          hint="Casilla nativa con estado de error y foco visible."
          name="checkbox"
          title="Checkbox"
        />
        <ComponentExampleCard
          hint="Etiqueta, ayuda, error y control con IDs estables."
          name="field"
          title="Field"
        />
      </div>
    </section>
  )
}
