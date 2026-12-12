# @chelalo/quark-ui

Componentes React que se instalan como código fuente dentro de tu aplicación.

Candidata local `0.1.1-rc.3`, licencia MIT. No publicada todavía.

La entrega incluye estructura, tipografía, formularios, acciones, feedback,
temas e interacciones. El CLI copia solo los archivos solicitados, conserva tus
modificaciones, bloquea colisiones antes de escribir y declara las dependencias
npm que necesitan `Select` y `Tooltip`.

## Uso

Desde la raíz de una app Vite con React, TypeScript y alias `@/`:

```bash
TARBALL=/ruta/al/chelalo-quark-ui-0.1.1-rc.3.tgz
npm exec --package="$TARBALL" -- quark-ui init
npm exec --package="$TARBALL" -- quark-ui add card button --dry-run
npm exec --package="$TARBALL" -- quark-ui add card button
npm exec --package="$TARBALL" -- quark-ui add field input-text input-password
npm exec --package="$TARBALL" -- quark-ui add select tooltip dialog accordion
npm exec --package="$TARBALL" -- quark-ui add data-table
npm exec --package="$TARBALL" -- quark-ui list
npm exec --package="$TARBALL" -- quark-ui diff button
npm exec --package="$TARBALL" -- quark-ui doctor
```

La candidata no está publicada: estos comandos usan el tarball local. Después
de la publicación autorizada:

```bash
npx @chelalo/quark-ui@0.1.1-rc.3 init
```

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
- Composición y feedback: `Card`, `Badge`, `Separator`, `Skeleton`, `Spinner`,
  `Tooltip`, `Dialog`, `Accordion`, `Paginator`.
- Datos: `DataTable` con modos cliente, servidor y cursor.

`Field` asocia etiqueta, ayuda, error y control mediante IDs estables y conserva
las relaciones aportadas por el consumidor. `InputPassword` alterna la
visibilidad sin perder valor, foco ni selección. `Select` admite selección
simple, búsqueda local y búsqueda remota con la misma implementación. `Dialog`
usa el elemento nativo y monta los paneles flotantes en su propio host.

## Dependencias npm

`Select` y `Tooltip` necesitan `@floating-ui/dom` para el posicionamiento.
`DataTable` necesita además `@tanstack/react-table` v8. El CLI instala solo las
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
`ui-local.json`. No modifica tus archivos existentes.

## Comandos

- `init` prepara la configuración y los tokens base.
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
