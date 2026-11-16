# Local issue-status update drafts

Prepared from the live issue bodies and comments on 2026-11-15 using `gh issue` from this repository. These drafts have **not been published**. All four issues were OPEN when read. Runtime evidence below was obtained locally; no commit references or remote publication are claimed. Re-read the issue and replace pending evidence before any authorized tracker update.

## Canonical issue references

Use these current links instead of bare historical phase/issue numbers. Old comments describe historical progress and do not override the current body or later accepted ADRs.

| Current issue | Meaning |
| --- | --- |
| [#2 Bootstrap Prisma, Supabase, Auth.js, and the shared content boundary](https://github.com/Lelieur/Portfolio/issues/2) | Application/authentication/content foundation and real PostgreSQL validation. |
| [#3 Migrate Thoughts onto reusable editorial CMS](https://github.com/Lelieur/Portfolio/issues/3) | Thoughts adoption and all current editorial/public criteria. |
| [#9 Build reusable editorial CMS foundation](https://github.com/Lelieur/Portfolio/issues/9) | Shared content/editorial foundation, rather than a second CMS. |
| [#16 refactor(ui): implement shared visual bible](https://github.com/Lelieur/Portfolio/issues/16) | Public/Admin visual system and visual/accessibility validation. |

Historical references in comments to System/Light/Dark are superseded by ADR-0009 and the current Light/Dark issue body. Early statements that Thoughts only lacked PostgreSQL validation do not establish completion of the later rich-document/editorial acceptance criteria. Historical references to an embedded preview or deferred editor/media work must be checked against the current issue body.

## Draft for foundation issue #2

Estado local preparado, sin publicar: la base Prisma, Auth.js y el boundary compartido cuentan con implementación y tests de comportamiento según el historial y el repositorio. El issue permanece abierto. Verificado ahora contra PostgreSQL local dedicado: conexión, guardado privado, publicación, revisión privada posterior, despublicación y aislamiento de dominios; `npm run test:integration` pasa. El smoke de Chromium verifica autenticación y el recorrido editorial. Supabase de producción sigue sin validarse y no se confirma cierre completo del issue. La nueva capa de integración debe exigir `TEST_DATABASE_URL` con nombre de base terminado en `_test`, sin fallback a `DATABASE_URL`, y limpiar exclusivamente sus propios fixtures. Preparar esa capa o pasar tests en memoria no demuestra todavía conexión real ni cumplimiento del destino Supabase. No se declara ningún commit nuevo ni publicación remota en este borrador.

## Draft for Thoughts issue #3

Estado local preparado, sin publicar: existen el slice de Thoughts, lecturas públicas y comportamiento Draft/Published, pero hay que revisar todos los criterios actuales de este issue. Los comentarios iniciales sobre preview o validación PostgreSQL pendiente no equivalen al cierre del alcance editorial ampliado. Verificar por separado documento TipTap/HTML seguro, metadatos derivados y overrides, imágenes/cover, settings y publicación, acciones/rutas admin, redirects y lectura pública. La base reutilizable corresponde al [issue #9](https://github.com/Lelieur/Portfolio/issues/9); Thoughts la adopta sin duplicarla. Pasan la integración contra PostgreSQL local real y el smoke de Chromium para login, draft, publish, revisión privada y unpublish. Esto no acredita uploads Cloudinary, redirects ni todos los criterios editoriales. El issue permanece abierto; este borrador no acredita commits ni push.

## Draft for reusable foundation issue #9

Estado local preparado, sin publicar: la dirección aprobada es profundizar `src/server/content` y reutilizar el shell editorial existente; ADR-0010 documenta la organización por dominio. Esto no acredita por sí solo todos los criterios de la foundation. Falta contrastar la reutilización real del módulo/shell, lifecycle compartido, errores, documentos, uploads y feedback contra los consumidores y los criterios actuales. No se propone FSD, un generador genérico de formularios ni una reescritura completa del CMS. El issue permanece abierto y la aplicación de cada dominio requiere bloques verificados propios. No se declara publicación remota.

## Draft for visual-system issue #16

Estado local preparado, sin publicar: los últimos comentarios registran migraciones de Admin y Public UI y checks locales del pase histórico. Quedan por acreditar las comprobaciones end-to-end Light/Dark, teclado, focus visible, errores, reduced-motion y WCAG AA en las rutas del issue. La preferencia vigente es Light/Dark con inicialización desde el dispositivo cuando no hay selección persistida; System no es un modo seleccionable. El smoke de Chromium ya pasa para inicialización Light/Dark desde dispositivo, toggle por Tab/Enter y persistencia. Se corrigió la sincronización del botón con el tema durante hidratación. Esto no sustituye la inspección visual completa, reduced-motion ni la revisión WCAG requerida. El issue permanece abierto; no se afirma que esta documentación cierre criterios ni que existan commits/push nuevos.

## Before publication

Replace planned checks with actual commands, results and current coverage. State implemented and verified criteria separately, link validated local commits only when they exist, and explicitly mark any not yet pushed. Keep issues open until every criterion and the authorized remote verification pass. Publish only with authorization following [issue-tracker.md](issue-tracker.md).
