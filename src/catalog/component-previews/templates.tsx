import previewStyles from '@/catalog/component-previews/previews.module.css'
import { Text } from '@/components/atoms/text'
import { AuthLayout } from '@/components/templates/auth-layout'
import { DashboardLayout } from '@/components/templates/dashboard-layout'

const navigation = (
  <div className={previewStyles.navList}>
    <a className={previewStyles.navLink} href="#componente-sidebar">
      Resumen
    </a>
    <a className={previewStyles.navLink} href="#componente-sidebar">
      Equipo
    </a>
  </div>
)

function DashboardLayoutPreview() {
  return (
    <DashboardLayout
      as="div"
      fullHeight={false}
      sidebar={{
        navigation,
        navigationLabel: 'Navegación del panel de ejemplo',
      }}
    >
      <Text typographyWeight="medium">Contenido principal del panel</Text>
      <Text typographySize="small">
        La navegación y el contenido viven en slots separados.
      </Text>
    </DashboardLayout>
  )
}

function AuthLayoutPreview() {
  return (
    <AuthLayout
      as="div"
      fullHeight={false}
      intro={
        <div className={previewStyles.layoutCopy}>
          <Text typographyWeight="medium">Bienvenida</Text>
          <Text typographySize="small">
            Introducción opcional para presentar el acceso.
          </Text>
        </div>
      }
    >
      <div className={previewStyles.layoutCopy}>
        <Text typographyWeight="medium">Inicia sesión</Text>
        <Text typographySize="small">
          El formulario lo aporta la aplicación.
        </Text>
      </div>
    </AuthLayout>
  )
}

export const templatePreviews = {
  'auth-layout': AuthLayoutPreview,
  'dashboard-layout': DashboardLayoutPreview,
}
