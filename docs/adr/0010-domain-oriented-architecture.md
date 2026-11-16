# Retain domain-oriented modules and deepen the shared content boundary

Status: Accepted

## Context

The App Router owns routes and HTTP edges in `src/app`. `src/server/content` already owns the versioned Draft/Published boundary and Prisma store; `src/server/thoughts` supplies Thoughts behavior, validation, queries and actions. Shared editorial composition exists in `src/components/admin/EditorialShell.tsx`, while the repository-owned generic UI API lives in `src/components/ui`. Other domains still include legacy sources during incremental migration.

The reusable editorial foundation requested by [issue #9](https://github.com/Lelieur/Portfolio/issues/9) must deepen this existing content module. A separate CMS per domain would duplicate lifecycle behavior, while a whole-tree architecture migration would expand the work beyond observable acceptance criteria.

## Decision

Retain the current domain-oriented organization. Keep pages/route handlers as adapters, Prisma access server-side, and domain behavior behind explicit public seams. Strengthen `src/server/content` for shared persistence, Draft/Published lifecycle, public/admin reads, timestamps, publish/unpublish semantics and common errors. Domain modules supply only varying content shapes, parsing, summaries, ordering, derivation rules and editor internals.

Reuse the editorial shell and repository-owned UI API. Domain editors remain explicit; About and Now retain their fixed authored shapes. Do not introduce a generic form generator, a parallel CMS module or a table per domain. Preserve validation, authorization, error handling, accessibility and the public Published-only read boundary while extracting shared behavior.

Develop changes in small verified blocks under [workflow.md](../agents/workflow.md), using agreed public seams and red → green → small refactor for behavior. Incremental adoption follows [ADR-0002](0002-incremental-content-migration.md) and the [migration plan](../next16-react19-prisma-migration-plan.md); verify current live issue criteria before claiming any domain complete.

## Consequences and deferred work

This decision describes module responsibilities; it does not claim the entire reusable CMS acceptance scope is implemented. Each domain adopts the shared seam through independently verifiable changes. Existing legacy routes and sources remain until parity and publication are verified.

Defer Feature-Sliced Design (FSD), a whole-CMS rewrite, broad folder relocation and CI expansion. None is required for the approved local workflow and test foundations. Revisit only when a concrete domain requirement demonstrates a gap, through a separate scoped decision.
