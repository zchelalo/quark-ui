# Quark UI · Convenciones del repositorio

Guía local para contribuir sin romper la arquitectura ni el contrato de
distribución del registro.

## Arquitectura y tamaño de archivos

- Los componentes viven en `src/components/{atoms,molecules,organisms,templates}`.
  Mantén cada componente en su carpeta con su CSS Module y su prueba.
- Extrae helpers, tipos, subcomponentes y hooks a archivos hermanos cuando un
  módulo crezca. Objetivo ~200 líneas y máximo normal 300 líneas para archivos
  fuente `.ts`/`.tsx` (las pruebas y archivos generados quedan exentos).
- Excepciones deliberadas por tamaño:
  - `src/catalog/catalog.module.css`: estilos compartidos por muchas demos
    independientes y sus estados responsive; dividirlo fragmentaría reglas
    transversales de secciones, grids y estados.
  - `src/catalog/component-index.module.css`: estilos del índice, detalle y
    selector móvil del catálogo; sus media queries y superficies dependen de
    una misma jerarquía visual.
- No cambies APIs públicas de componentes ni el comportamiento existente para
  cumplir una convención de estilo.

## Registro de componentes

- Cualquier archivo nuevo que forme parte de un componente o de sus helpers
  compartidos debe añadirse a `registry/items/<elemento>.json`.
- El registro solo admite imports `@/` que estén dentro del cierre de archivos
  declarado para cada elemento. Ejecuta `pnpm build:registry` tras añadir o
  mover archivos y valida con `pnpm test:install --item <nombre>`.
- Los componentes se distribuyen como código fuente: conserva los imports
  relativos del paquete CLI publicados con extensión `.js` (`NodeNext`), pero
  en `src/` usa siempre el alias `@/...` (también dentro del catálogo).

## Internacionalización (español primero)

- La librería tiene textos accesibles y valores por defecto en español
  (`aria-label`, mensajes de estado, etiquetas de paginación, etc.).
- No se añade una dependencia ni un runtime de i18n. Si un consumidor necesita
  traducir, los componentes exponen props de sobrescritura para los textos
  relevantes (por ejemplo `aria-label`, `showPasswordLabel`,
  `hidePasswordLabel`, `emptyMessage`, `loadingLabel`, `retryLabel`).
- Al añadir textos nuevos, usa español como valor por defecto y, si es un texto
  visible recurrente o de accesibilidad, ofrece una prop para reemplazarlo.

## Validación

- Cambios de código: `pnpm lint`, `pnpm typecheck` y `pnpm test`.
- Cambios en `registry/items` o helpers de componentes: `pnpm build:registry` y
  la prueba de instalación del elemento afectado.
- Cambios de UI o catálogo: `pnpm build` y `pnpm test:e2e` (Playwright/axe).
- Antes de publicar: sigue la sección de publicación de
  `docs/DEVELOPMENT.md`.
