# Desarrollo de @chelalo/quark-ui

Componentes React instalables como código fuente. La raíz mantiene la
implementación, el catálogo y las pruebas; `packages/cli` es el paquete
publicable.

## Requisitos

- Node 24
- pnpm 10

## Comandos

```bash
pnpm install
pnpm dev            # catálogo en http://localhost:5173
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
pnpm test:install
```

`pnpm build` genera el registro desde `src/`, compila el CLI y construye el
sitio. `pnpm test:install` empaqueta `packages/cli` y prueba el tarball en
consumidores temporales con npm y con un monorepo pnpm. También instala cada
elemento del registro por separado, verifica archivos y dependencias, repite la
instalación y compila; `pnpm test:install --item <nombre>` repite solo uno.
`pnpm test:install --tarball <archivo.tgz>` reutiliza un tarball ya generado sin
volver a empaquetarlo, y falla si el registro empaquetado no coincide con
`registry/items`.

## Estructura

- `src/components/{atoms,molecules,organisms,templates}`: implementación única.
- `src/catalog`: catálogo que importa esos componentes.
- `src/app`: tokens, tipografía y temas.
- `registry/items`: archivos, dependencias y relaciones de cada pieza.
- `scripts/build-registry.ts`: validación y generación del registro.
- `packages/cli`: CLI, licencia, changelog y registro compilado.
- `fixtures/vite`: consumidor sintético para pruebas externas.
- `e2e`: pruebas Playwright del catálogo.

## CLI local

```bash
pnpm build
npm pack ./packages/cli --pack-destination /tmp
TARBALL=/tmp/chelalo-quark-ui-0.3.1.tgz
npm exec --package="$TARBALL" -- quark-ui init --configure
npm exec --package="$TARBALL" -- quark-ui add card button
```

Tras publicar, el mismo ejecutable se usa con:

```bash
npx @chelalo/quark-ui@0.3.1 init --configure
```

## Configuración automática

`init --configure` modifica solo lo necesario para instalar componentes:

- Añade `@/*` → `./src/*` al tsconfig que compila `src` mediante
  `jsonc-parser`, conservando comentarios.
- Añade `@` al objeto `resolve.alias` de Vite leyendo el archivo con el AST de
  TypeScript y añade el import de `node:url` si falta. Los comentarios y los
  alias ajenos se conservan.
- Inserta los imports de tokens en la entrada declarada por `index.html`, en
  orden base → suplementario.
- Compara `src/app/typography.css` con la copia canónica del catálogo cuando ya
  existe. Solo avisa de clases o propiedades ausentes; los valores propios se
  conservan y la hoja nunca se sobrescribe. Para fusionar, usa
  `quark-ui diff text --export <carpeta>`.

Si un alias apunta a otro destino, `resolve` o `alias` no son objetos literales,
hay un spread, una clave calculada o una propiedad duplicada en el objeto de
configuración, `resolve` o `alias`, la configuración es dinámica o la entrada no
es inequívoca, el CLI se detiene sin escribir y muestra el cambio manual. Los
imports de tokens invertidos o duplicados también requieren corrección manual.
`--dry-run` permite revisar el plan. `add` nunca edita la configuración.

## Convenciones de código

Consulta `AGENTS.md` para las reglas locales: tamaño de módulos (~200 líneas,
máximo normal 300 en `.ts`/`.tsx`), alias `@/` en `src/`, español primero con
props de sobrescritura para textos en lugar de un runtime de i18n y la
obligación de declarar en `registry/items` cualquier archivo nuevo de un
componente.

Los CSS Modules del catálogo (`src/catalog/catalog.module.css` y
`src/catalog/component-index.module.css`) son excepciones deliberadas de
tamaño: concentran estilos transversales de muchas demos y responsive que se
fragmentarían peor si se dividieran por componente.

## Catálogo en GitHub Pages

El workflow `.github/workflows/pages.yml` construye el sitio con
`pnpm install --frozen-lockfile` y `pnpm build`, y publica `dist/` al hacer
push a `main` o al lanzarlo manualmente. El build de producción usa la base
`/quark-ui/`. El repositorio debe tener **Settings → Pages → Source →
GitHub Actions**.

El índice `#componentes` reúne una ficha por componente con comando, import,
props, dependencias y enlace a la demo. Los comandos y las dependencias salen
del registro de `registry/items`; el control **Densidad** solo cambia el
espaciado del catálogo, no los componentes de ejemplo. Al abrir o recargar una
URL con `#componente-…`, el catálogo resuelve el ancla después del montaje, deja
el título visible bajo la cabecera y le da foco para que el siguiente `Tab`
llegue a los controles de la ficha.

## Integración continua

`.github/workflows/ci.yml` ejecuta lint, typecheck, pruebas unitarias, build,
Playwright/axe y la matriz aislada de instalación en cada pull request y en
cada push a `main`. La matriz crea un consumidor limpio por ítem, verifica
archivos, dependencias, segunda instalación y build. El consumidor principal
también comprueba en navegador las piezas nuevas y la actualización de
`DataTable` desde el paquete publicado `0.2.2`, incluida la protección de copias
personalizadas.

## Jenkins

El `Jenkinsfile` ejecuta las mismas comprobaciones que GitHub Actions en un
agente con etiqueta `linux-agent-v2`: instalación con lockfile, lint, typecheck, pruebas
unitarias, build, Playwright/axe y la matriz aislada de instalación. El agente
solo necesita Node 24, pnpm 10, Docker CLI y acceso al Docker del host; los
navegadores y la matriz se ejecutan dentro de la imagen oficial de Playwright
para no depender de librerías gráficas en el agente. El job debe configurarse
como Pipeline desde SCM, usando el `Jenkinsfile` del repositorio. Mantén GitHub
Actions activo hasta que el webhook de Jenkins publique el estado del commit y
se decida mover el check obligatorio.

## Accesibilidad

Las pruebas automáticas usan `@axe-core/playwright` con las reglas WCAG A/AA:

```bash
pnpm exec playwright test e2e/catalog-a11y.spec.ts
```

Cubren la portada, el formulario con errores, la tabla, una ficha abierta con
densidad compacta, el diálogo con un Select abierto y las seis combinaciones de
marca y tema, en 360, 768 y 1440 px. `pnpm test:e2e` incluye estos escaneos
junto con las pruebas de teclado, foco, enlaces directos, movimiento reducido y
desbordamiento.

Revisión manual:

| Comprobación | Estado |
|---|---|
| Navegación completa sin ratón, incluido el índice y sus `details` | Verificada en Playwright |
| Enlaces directos a una ficha y recarga | Verificada en el build de producción local |
| Foco visible y enlace de salto al contenido | Verificada en Playwright |
| Movimiento reducido | Verificada en Playwright |
| Prueba manual con teclado en flujos principales | Verificada manualmente |
| Zoom real del navegador al 200 % | Verificada manualmente; el layout se prueba a 360, 768 y 1440 px |
| Lector de pantalla (NVDA, VoiceOver) | Pendiente de revisión manual |

Axe no sustituye la revisión manual ni certifica WCAG por sí solo.

## Publicación

El paquete público es solo `packages/cli`. La raíz permanece privada. Antes de
publicar:

1. Ejecutar todas las validaciones y `pnpm test:install`.
2. Generar el tarball final una vez, revisar su contenido, manifiesto y SHA-256.
3. Publicar exactamente ese archivo con `--access public` y la etiqueta `latest`.
4. Confirmar que `npm view @chelalo/quark-ui@latest version` devuelve la versión
   publicada; descargar el paquete con `npm pack @chelalo/quark-ui@<versión>`,
   verificar su SHA-256 y ejecutar `pnpm test:install --tarball <descargado.tgz>`.
5. Actualizar el inventario publicado del catálogo solo cuando la versión ya
   esté disponible en npm y verificar el despliegue de Pages.

## Licencia

MIT. Consulta `packages/cli/LICENSE`.
