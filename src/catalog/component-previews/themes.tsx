import previewStyles from '@/catalog/component-previews/previews.module.css'
import { Button } from '@/components/atoms/button'
import { Text } from '@/components/atoms/text'

export function ThemePreview({ theme }: { theme: 'clinical' | 'editorial' }) {
  return (
    <div className={previewStyles.themePreview} data-brand={theme}>
      <div className={previewStyles.swatches} aria-hidden="true">
        <span style={{ backgroundColor: 'var(--color-primary)' }} />
        <span style={{ backgroundColor: 'var(--color-primary-soft)' }} />
        <span style={{ backgroundColor: 'var(--color-surface-strong)' }} />
        <span style={{ backgroundColor: 'var(--color-border-strong)' }} />
      </div>
      <Text typographySize="small">
        Ámbito de marca con tokens de color, radio y tipografía propios.
      </Text>
      <div className={previewStyles.toolbar}>
        <Button size="sm">Acción de marca</Button>
        <Button appearance="outlined" size="sm" variant="default">
          Secundaria
        </Button>
      </div>
    </div>
  )
}
