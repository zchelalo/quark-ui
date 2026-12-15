# Changelog

## 0.4.0

- Reorganización interna de componentes, catálogo y CLI para separar módulos
  por responsabilidad y mantener los cierres del registro.
- Mejoras de accesibilidad y teclado en overlays, pestañas y formularios:
  orden de tabulación de portales, foco inicial y reapertura de diálogos,
  reintentos con foco restaurado y pestañas deshabilitadas por `fieldset`.
- Los calendarios respetan `min` y `max` de forma independiente, deshabilitan
  meses sin días disponibles y eligen el mes permitido más cercano.
- Correcciones en `Toast`, `OtpInput`, `InputText`, `DataTable`, `Popover`,
  `Tooltip` y `ActionMenu`, además de etiquetas accesibles opcionales en
  `FileInput`, `OtpInput` y `DataTable`.
- El CLI valida el registro y los manifiestos antes de escribir, y restaura los
  lockfiles binarios byte a byte al revertir una instalación fallida.

## 0.3.1

- `init` y `doctor` comparan `src/app/typography.css` con la tipografía
  canónica del catálogo cuando el archivo ya existe. Avisan de clases o
  propiedades ausentes sin sobrescribir valores propios y sugieren
  `quark-ui diff text --export <carpeta>` para fusionar la propuesta.
- El diagnóstico usa `postcss` y trata CSS inválido, errores de lectura o
  enlaces fuera de la aplicación como avisos, sin bloquear ni exponer
  contenido.
- El catálogo muestra dos marcas simultáneas con portales propios para
  `Select` y verifica su aislamiento en navegador.

## 0.3.0

- Nuevos componentes: `ActionMenu`, `Alert`, `AuthLayout`, `AutocompleteInput`,
  `Avatar`, `Breadcrumbs`, `DashboardLayout`, `DatePicker`, `DateRangePicker`,
  `EmptyState`, `FileInput`, `MultiSelect`, `OtpInput`, `Popover`, `RadioGroup`,
  `Sidebar`, `StatusIndicator`, `Switch`, `Tabs` y `Toast`.
- `DataTable` suma `toolbar` (búsqueda en cliente o controlada y acciones),
  `columnVisibility`, `rowSelection` por ID estable y `virtualization` opcional
  con `@tanstack/react-virtual` y alternativa «Mostrar todas las filas».
- `Checkbox` expone el estado indeterminado nativo.
- `DateRangePicker` comparte utilidades de fecha con `DatePicker`; `OtpInput`
  y `FileInput` cubren código de un solo uso y selección de archivos con
  `FormData`.
- Validación de instalación aislada para los 49 elementos del registro,
  actualización protegida desde `0.2.2` y comprobaciones en navegador del
  consumidor.

## 0.2.2

- `init --configure` rechaza spreads, claves calculadas, atajos y propiedades
  duplicadas en el objeto de configuración, en `resolve` o en `resolve.alias`.
  Así no puede asumir un alias que otra propiedad podría sobrescribir.
- El rechazo solo aplica a esos tres niveles; los spreads en `plugins` u otras
  ramas no bloquean la configuración.
- `doctor` explica el mismo motivo y no afirma que el alias esté configurado
  cuando no puede verificarlo.

## 0.2.1

- `init --configure` analiza la configuración de Vite con el AST de TypeScript
  en lugar de expresiones regulares; ignora comentarios, conserva otros alias y
  se detiene sin escribir ante configuraciones dinámicas.
- Los imports de tokens se detectan como imports estáticos y se añaden en orden
  base → suplementario; los imports invertidos o duplicados se reportan para
  corregirlos a mano.
- `doctor` reconoce las variables de `tokens.quark-ui.css` cuando se carga
  después de los tokens base y explica el motivo si no se carga.
- `init` comprueba enlaces simbólicos antes de escribir, igual que `add`.
- `typescript` pasa a ser dependencia del CLI para el análisis de Vite.

## 0.2.0

- `init --configure` prepara el alias `@/` en TypeScript y Vite y añade el
  import de los tokens en la entrada de una app Vite existente.
- `init` admite `--dry-run` y muestra el plan antes de escribir.
- La configuración solo se modifica si `--configure` está presente y puede
  aplicarse sin conflictos; `add` no edita la configuración de la app.
- El CLI depende de `jsonc-parser` para conservar comentarios en `tsconfig`.

## 0.1.1

- Primera versión estable publicada en npm con la etiqueta `latest`.
- Instrucciones de uso basadas en `npx @chelalo/quark-ui@0.1.1`.
- El catálogo se publica en GitHub Pages.

## 0.1.1-rc.3

- Paquete renombrado a `@chelalo/quark-ui`; el ejecutable sigue siendo
  `quark-ui`.
- Licencia MIT añadida al manifiesto y al tarball.
- Registro, CLI y raíz sincronizados en `0.1.1-rc.3`.

## 0.1.1-rc.2

- Catálogo y fixture migrados de `@vitejs/plugin-react-swc` a
  `@vitejs/plugin-react` 6.3.1 para eliminar el aviso de Vite 8.
- Ejemplos de consumo actualizados para ejecutar el tarball local con
  `npm exec --package=…`.

## 0.1.1-rc.1

### Interfaz

- `scrollbar-gutter: stable` en documento y superficies con scroll vertical.
- Entrada y salida animadas de `Dialog`, sincronizadas con el desbloqueo del
  scroll y la restauración del foco.
- Animación estable de `Accordion` para grid y padding.
- En paginación por cursor, Anterior y Siguiente permanecen visibles y se
  deshabilitan según disponibilidad.

### CLI

- Nuevos comandos `list`, `diff`, `update` y `doctor`.
- `diff --export` genera una propuesta sin tocar los originales.
- Instalación automática de dependencias faltantes con el gestor detectado.
- Detección del lockfile del workspace para `--cwd apps/web`.
- Los hashes de archivos compartidos se mantienen coherentes al actualizar.
- El rollback contempla el lockfile de la raíz del monorepo.

### Datos

- `DataTable` con modos cliente, servidor y cursor.
- `Paginator` con totales solo cuando se conocen.

## 0.1.0

- Primera entrega local: estructura, tokens, Button, Card, tipografía,
  formularios, feedback, temas, Select, Tooltip, Dialog y Accordion.
