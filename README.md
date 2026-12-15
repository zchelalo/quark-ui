# quark-ui

Componentes React que se instalan como código fuente dentro de tu aplicación.
El repositorio mantiene una sola implementación en `src/`; el sitio de ejemplos y
el registro del CLI se generan desde esos mismos archivos.

Estado: **@chelalo/quark-ui se publica en npm**. El catálogo está en
<https://zchelalo.github.io/quark-ui/>; la raíz del repositorio sigue privada.
Incluye estructura, tipografía, formularios, feedback, dos temas de marca,
interacciones, tablas con paginación local, remota y por cursor, y un CLI con
instalación, actualización, diagnóstico y exportación de propuestas.

## Requisitos

- Node 24
- pnpm 10

## Ver la demo

```bash
pnpm install
pnpm dev
```

El catálogo abre en `http://localhost:5173`; la versión publicada está en
<https://zchelalo.github.io/quark-ui/>. Incluye un explorador con árbol lateral
para elegir componente y ver su ejemplo, comando, import, props y dependencias,
además de cambio de densidad, tema (claro/oscuro/sistema) y marca
(base/clínica/editorial). Permite probar las
variantes de Button, el hover optativo, formularios con errores, contraseña y
React Hook Form, Select simple/local/remoto, MultiSelect, AutocompleteInput, DatePicker, DateRangePicker, OtpInput, FileInput, diálogo con capas, Tooltip,
Accordion, Tabs, Popover, ActionMenu, Breadcrumbs, RadioGroup, Switch, Alert, Toast, Avatar, EmptyState, Card, Badge, StatusIndicator, Skeleton, Spinner, tipografía, DataTable en modos
cliente, servidor y cursor con toolbar, visibilidad, selección y virtualización opcional, Sidebar y plantillas AuthLayout y DashboardLayout.

## Comandos

```bash
pnpm dev            # catálogo en desarrollo
pnpm build          # registro + CLI + typecheck + build del sitio
pnpm lint           # Biome
pnpm test           # Vitest (componentes, interacciones y CLI)
pnpm test:e2e       # Playwright y axe: 360, 768 y 1440 px
pnpm test:install   # npm, pnpm y monorepo fuera del workspace
```

`pnpm test:install` crea carpetas temporales bajo `/tmp/opencode`, empaqueta
`packages/cli`, instala el `.tgz` en un prefijo aislado y ejecuta el binario
contra el consumidor completo, la configuración automática, una colisión y un
monorepo pnpm. Además instala **cada elemento del registro por separado** en un
consumidor limpio, comprueba archivos y dependencias, repite la instalación y
compila. La salida incluye las rutas, una captura y `summary.json`.

Para repetir un solo elemento:

```bash
pnpm test:install --item data-table
```

## Usar el CLI en una app

```bash
npx @chelalo/quark-ui@0.3.1 init --configure --dry-run
npx @chelalo/quark-ui@0.3.1 init --configure
npx @chelalo/quark-ui@0.3.1 add card button --dry-run
npx @chelalo/quark-ui@0.3.1 add card button
npx @chelalo/quark-ui@0.3.1 list
npx @chelalo/quark-ui@0.3.1 diff button
npx @chelalo/quark-ui@0.3.1 doctor
```

`init --configure` añade el alias `@/` a TypeScript y Vite, y el import de los
tokens en la entrada. `init` y `doctor` avisan de clases tipográficas ausentes
en un `src/app/typography.css` existente sin sobrescribir valores propios.
`--dry-run` muestra el plan sin escribir. `add` no modifica la configuración de
la app.

El paquete se distribuye con licencia MIT. La raíz del repositorio sigue
privada; solo se publica el CLI y su registro.

La app debe tener React 19 y Vite. `init --configure` prepara el alias `@/*` →
`./src/*`, el alias de Vite y el import de tokens; también funciona en apps ya
preparadas. El resultado se importa desde la propia app:

```tsx
import { Button } from '@/components/atoms/button'
import { InputText } from '@/components/atoms/input-text'
import { Card } from '@/components/molecules/card'
import { Field } from '@/components/molecules/field'
import { Paginator } from '@/components/molecules/paginator'
import { Select } from '@/components/molecules/select'
import { DataTable } from '@/components/organisms/data-table'
```

`init` escribe `ui-local.json` y los tokens base solo si faltan. `add` copia los
archivos y sus dependencias locales, registra hashes en `ui-local.lock.json` y
bloquea la operación completa ante una colisión. Una reinstalación sin cambios
no escribe nada; un archivo editado por la app nunca se sobrescribe.

`Select` y `Tooltip` usan `@floating-ui/dom` solo para geometría. `DataTable`
usa `@tanstack/react-table` v8 y `@tanstack/react-virtual` para la
virtualización opcional, y hereda Floating UI por el selector de tamaño de
página. El CLI instala solo las dependencias que faltan con el gestor detectado,
incluido el lockfile de la raíz en un monorepo. `--no-install` las deja como paso
manual y `--dry-run` no escribe ni ejecuta el gestor.

Los scrolls verticales usan `scrollbar-gutter: stable` y `scrollbar-width:
thin` con color de token. El espacio de la barra queda reservado, así que abrir
el diálogo no cambia el ancho del contenido. En las apps consumidoras, aplica la
misma regla a `html`; los componentes no imponen estilos globales.

`Dialog` anima entrada y salida con opacidad y desplazamiento corto. `Accordion`
anima grid y padding. En paginación por cursor, Anterior y Siguiente permanecen
visibles y se deshabilitan según disponibilidad.

Los temas `clinical` y `editorial` son optativos y se instalan por separado.
Deben importarse después de los tokens base y se activan con `data-brand`:

```tsx
import '@/app/tokens.css'
import '@/app/themes/editorial.css'
```

Esta entrega no publica ni consulta una API. React Hook Form solo se usa en el
sitio de ejemplos.

## Componentes

- **Estructura y texto**: `Box`, `FlexBox`, `ControlSurface`, `Text`, `Title`,
  `Label`, `Link`.
- **Acciones**: `Button` (incluye `scaleOnHover`), `IconButton`.
- **Formularios**: `InputText`, `InputPassword`, `TextArea`, `Checkbox`,
  `Field`, `Select`.
- **Composición y feedback**: `Card`, `Badge`, `Separator`, `Skeleton`,
  `Spinner`, `StatusIndicator`, `Tooltip`, `Dialog`, `Accordion`, `Tabs`, `Popover`, `ActionMenu`, `Breadcrumbs`, `RadioGroup`, `Switch`, `MultiSelect`, `AutocompleteInput`, `DatePicker`, `DateRangePicker`, `OtpInput`, `FileInput`, `Alert`, `Toast`, `Avatar`, `EmptyState`, `Paginator`, `Sidebar`, `AuthLayout`, `DashboardLayout`.
- **Datos**: `DataTable` con modos `client`, `server` y `cursor`, toolbar,
  visibilidad de columnas, selección por ID y virtualización opcional;
  `Paginator` conserva ambos botones en cursor.

`Field` conecta etiqueta, ayuda, error, `id`, `aria-describedby` y
`aria-invalid`; conserva las relaciones que ya aporta el consumidor.
`InputPassword` alterna la visibilidad sin perder valor, foco ni selección.
`Select` usa `searchMode="none" | "local" | "remote"` y teclado completo.
`Dialog` usa el elemento nativo, atrapa el foco y monta los paneles flotantes
dentro de su propio host para conservar tema y ámbito. `DataTable` usa tabla
semántica, cabeceras ordenables con `aria-sort`, acciones por celda y scroll
horizontal contenido.

## Estructura

```text
src/
  app/                 tokens.css, typography.css, themes/
  catalog/             catálogo de ejemplos
  components/
    atoms/             estructura, texto, acciones, formularios y feedback
    molecules/         card, field, badge, select, tooltip, dialog, accordion,
                       paginator
    organisms/         data-table, sidebar
    templates/         auth-layout, dashboard-layout
  hooks/               use-floating-panel
  constants/           clases de tipografía
  types/               tipografía y tamaños de control
  lib/                 cx, tipografía y contexto de capas
registry/items/        declaraciones de archivos y dependencias
scripts/               generador del registro y prueba de instalación
packages/cli/          binario y registro generado
fixtures/vite/         app consumidora sintética
e2e/                   pruebas de navegador
docs/                  plan y progreso
```

Convenciones: Atomic Design, carpetas kebab-case, exports nombrados,
`index.tsx` como implementación, CSS Modules colocalizados, alias `@/`, sin
barrels y nombres CSS `root`, `variantXxx`, `appearanceXxx`, `isXxx`.

El tema se activa con `data-theme="light"` o `data-theme="dark"` en `html` o en
un subárbol. La marca, con `data-brand="clinical"` o `data-brand="editorial"`.
Los componentes solo consumen tokens semánticos.

## Documentación

- [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) — estructura, comandos y proceso
  de publicación.
- [`packages/cli/CHANGELOG.md`](packages/cli/CHANGELOG.md) — cambios de versión.
- [`packages/cli/LICENSE`](packages/cli/LICENSE) — licencia MIT.
