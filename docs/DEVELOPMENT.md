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
consumidores temporales con npm y con un monorepo pnpm.

## Estructura

- `src/components/{atoms,molecules,organisms}`: implementación única.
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
TARBALL=/tmp/chelalo-quark-ui-0.1.1-rc.3.tgz
npm exec --package="$TARBALL" -- quark-ui init
npm exec --package="$TARBALL" -- quark-ui add card button
```

Tras publicar, el mismo ejecutable se usa con:

```bash
npx @chelalo/quark-ui@0.1.1-rc.3 init
```

## Publicación

El paquete público es solo `packages/cli`. La raíz permanece privada. Antes de
publicar:

1. Confirmar la licencia y el titular del copyright.
2. Ejecutar todas las validaciones y `pnpm test:install`.
3. Revisar el contenido del `.tgz` y su SHA-256.
4. Publicar el archivo exacto con `--access public` y una etiqueta de
   prepublicación cuando corresponda.

## Licencia

MIT. Consulta `packages/cli/LICENSE`.
