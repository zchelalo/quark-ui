# @chelalo/quark-ui

Componentes React que se instalan como código fuente dentro de tu aplicación.

Licencia MIT. Requiere Node 20.19 o superior.

La entrega incluye estructura, tipografía, formularios, acciones, feedback,
temas e interacciones. El CLI copia solo los archivos solicitados, conserva tus
modificaciones, bloquea colisiones antes de escribir y declara las dependencias
npm que necesitan `Select` y `Tooltip`.

## Uso

Desde la raíz de una app Vite con React y TypeScript:

```bash
npx @chelalo/quark-ui@0.4.0 init --configure --dry-run
npx @chelalo/quark-ui@0.4.0 init --configure
npx @chelalo/quark-ui@0.4.0 add card button --dry-run
npx @chelalo/quark-ui@0.4.0 add card button
npx @chelalo/quark-ui@0.4.0 add field input-text input-password
npx @chelalo/quark-ui@0.4.0 add select tooltip dialog accordion
npx @chelalo/quark-ui@0.4.0 add data-table
npx @chelalo/quark-ui@0.4.0 list
npx @chelalo/quark-ui@0.4.0 diff button
npx @chelalo/quark-ui@0.4.0 doctor
```

`init --configure` añade el alias `@/` a `tsconfig` y a Vite, y el import de los
tokens en la entrada de la app. Lee la configuración de Vite con el AST de
TypeScript, mantiene los imports de tokens en orden base → suplementario y no
modifica alias ajenos. Si la configuración es dinámica, usa spreads o claves
calculadas en `resolve`/`alias`, o entra en conflicto, se detiene sin escribir y
muestra el cambio manual. Si ya existe `src/app/typography.css`, `init` y
`doctor` avisan de clases o propiedades tipográficas ausentes sin sobrescribir
tus valores; `quark-ui diff text --export <carpeta>` prepara la propuesta.
Usa `--dry-run` para revisar el plan y `--cwd` en un monorepo. `add` nunca
modifica la configuración de tu aplicación.

Los archivos se copian dentro de tu proyecto; el paquete no se importa en
tiempo de ejecución.

El resultado vive en tu `src/components` y se importa desde tu propio alias:

```tsx
import { Button } from '@/components/atoms/button'
import { InputText } from '@/components/atoms/input-text'
import { Card } from '@/components/molecules/card'
import { Field } from '@/components/molecules/field'
import { Select } from '@/components/molecules/select'
import { DataTable } from '@/components/organisms/data-table'
```

## Componentes

- Estructura y texto: `Box`, `FlexBox`, `ControlSurface`, `Text`, `Title`,
  `Label`, `Link`.
- Acciones: `Button` (incluye `scaleOnHover`), `IconButton`.
- Formularios: `InputText`, `InputPassword`, `TextArea`, `Checkbox`, `Field`,
  `Select`.
- Composición y feedback: `Card`, `Badge`, `StatusIndicator`, `Separator`, `Skeleton`, `Spinner`,
  `Tooltip`, `Dialog`, `Accordion`, `Tabs`, `Popover`, `ActionMenu`, `Breadcrumbs`, `RadioGroup`, `Switch`, `MultiSelect`, `AutocompleteInput`, `DatePicker`, `DateRangePicker`, `OtpInput`, `FileInput`, `Alert`, `Toast`, `Avatar`, `EmptyState`, `Paginator`, `Sidebar`, `AuthLayout`, `DashboardLayout`.
- Datos: `DataTable` con modos cliente, servidor y cursor, toolbar, visibilidad de columnas, selección por ID y virtualización opcional.
- Layouts: `Sidebar`, `AuthLayout` y `DashboardLayout` con slots de navegación y contenido.

`Field` asocia etiqueta, ayuda, error y control mediante IDs estables y conserva
las relaciones aportadas por el consumidor. `InputPassword` alterna la
visibilidad sin perder valor, foco ni selección. `Select` admite selección
simple, búsqueda local y búsqueda remota con la misma implementación. `Dialog`
usa el elemento nativo y monta los paneles flotantes en su propio host.

## Dependencias npm

`Select` y `Tooltip` necesitan `@floating-ui/dom` para el posicionamiento.
`DataTable` necesita además `@tanstack/react-table` v8 y `@tanstack/react-virtual` para la virtualización opcional. El CLI instala solo las
dependencias que faltan usando el gestor detectado. En un monorepo busca el
lockfile en la raíz, pero escribe en la aplicación indicada con `--cwd`.

`--dry-run` no escribe ni instala. `--no-install` deja el comando manual:

```bash
pnpm add @floating-ui/dom@^1.8.0 @tanstack/react-table@^8.21.3
```

## Temas

Los temas son opcionales y se instalan por separado. Deben importarse después de
los tokens base y se activan con `data-brand`:

```tsx
import '@/app/tokens.css'
import '@/app/themes/editorial.css'
```

```html
<html data-brand="editorial" data-theme="dark">
```

## Requisitos

- React 19 y Vite.
- TypeScript con `@/*` → `./src/*`.
- El alias `@` en la configuración de Vite.
- Un único import de los tokens base en la entrada de la app.

`init` verifica esa configuración, escribe los tokens base si faltan y crea
`ui-local.json`. Con `--configure` también añade el alias `@/` y el import de
los tokens cuando puede hacerlo sin conflictos. Nunca sobrescribe alias ajenos,
tokens propios ni archivos editados; si detecta una configuración ambigua se
detiene y muestra el cambio manual.

## Comandos

- `init` prepara la configuración y los tokens base. `--configure` añade los
  alias y el import de tokens; `--dry-run` muestra el plan.
- `add` instala componentes y sus dependencias locales.
- `list` muestra catálogo, versión y estado de cada elemento.
- `diff` compara la copia local con el catálogo; `--export <dir>` genera una
  propuesta sin tocar los originales.
- `update` solo reemplaza archivos cuyo hash instalado sigue intacto.
- `doctor` revisa alias, tokens, imports, versiones, archivos y dependencias.

## Protección de cambios

`ui-local.lock.json` guarda la versión y el hash de cada archivo instalado.
Volver a instalar un archivo intacto no lo modifica. Un archivo editado, borrado
o creado por la aplicación nunca se sobrescribe: la operación completa se
bloquea antes de escribir.

## Contenido del paquete

El paquete solo publica el binario y el registro generado. No incluye el sitio de
demostración, las pruebas, React Hook Form ni la documentación interna.

## Licencia

MIT. Consulta [`LICENSE`](./LICENSE).
