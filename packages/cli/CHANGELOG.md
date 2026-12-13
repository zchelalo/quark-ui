# Changelog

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
