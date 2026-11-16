# Next.js 16 + React 19 + Prisma/PostgreSQL Migration Plan

## Objective
Modernize this portfolio to a fully server-first Next.js application with SSR-oriented data flow, Prisma as the ORM, and PostgreSQL as the primary database. This document is the working contract for future iterations, including sessions with smaller or older GPT models.

## Current Repository State
- The declared stack is Next.js `16.4.6`, React/React DOM `^19.3.1`, Tailwind CSS 4, and Prisma 7 with PostgreSQL. `package.json`, `package-lock.json`, and `.nvmrc` are authoritative for dependency and Node versions; do not downgrade to the historical baseline below.
- Prisma infrastructure, Auth.js owner authentication, the versioned content boundary, and the Thoughts rich-document/admin flows are implemented. This does not mean their parent issues are closed; check the full issue body and comments for remaining acceptance work.
- Thoughts queries read PostgreSQL directly. Projects still use MongoDB/Mongoose through internal HTTP loaders with `NEXT_PUBLIC_BASE_URL`; other domains retain legacy sources until parity is verified.
- Behavior tests exist for the shared content boundary and Thoughts domain. Run `npm run test:content`; dedicated PostgreSQL integration tests and a Chromium editorial smoke suite are available through `npm run test:integration` and `npm run test:e2e`. Run them before claiming runtime parity.
- UI decisions live in `docs/ui-visual-bible.md`, `CONTEXT.md`, and the relevant ADRs. The current theme control is Light/Dark with device-based initialization, not a three-state selector.
- Before continuing a phase, read its live GitHub issue including comments. Work only on pending acceptance criteria; the original sequence below is not an instruction to repeat completed steps.

## Historical Version Baseline (confirmed on 2026-03-09)
This records the original planning baseline, not the current dependency target.
- `next`: `16.1.6`
  - Confirmed from the official npm registry package metadata: `https://registry.npmjs.org/next/latest`
- `react`: stable branch `19.2`, security-fixed published stable `19.2.4`
  - React 19.2 was announced on the official React blog on 2025-10-01.
  - React 19.2.4 was published as a safe patched stable release in the official React security post on 2026-01-26.
- `react-dom`: align to the same React version, target `19.2.4`

## Architecture Snapshot At The Start Of The Migration
- Framework: Next.js App Router (`src/app`)
- Styling: Tailwind CSS
- Database access: MongoDB via Mongoose
- Current data flow:
  - Server Components call `fetch()` against internal API routes using `NEXT_PUBLIC_BASE_URL`
  - Route handlers in `src/app/api/projects/**` query Mongoose models
  - Cache policy is mostly `no-store`
- External content:
  - Medium RSS is fetched server-side

## Original Problems To Solve
1. Server Components are calling this same app over HTTP instead of importing server data functions directly.
2. `NEXT_PUBLIC_BASE_URL` is an unnecessary indirection for internal server reads.
3. Mongoose + MongoDB does not fit the new target stack.
4. Data types are loosely modeled (`Record<string, string>`, `Schema.Types.Mixed`), which will become painful in Prisma.
5. `no-store` is used broadly, which removes many of Next’s caching and revalidation advantages.
6. There was no automated test suite protecting the migration. Behavior tests now exist; smoke end-to-end coverage is still pending.

## Target Architecture
- Next.js 16 App Router
- React 19.2.4
- PostgreSQL
- Prisma ORM
- Server-first rendering
- Route handlers only where a public HTTP API is actually needed
- Direct server data access from pages/layouts/server utilities
- Explicit caching strategy:
  - `no-store` only for truly dynamic data
  - `revalidate` where stale-while-revalidate is acceptable
  - static rendering only where content is effectively immutable

## Core Next.js 16 / React 19 Best Practices To Apply

### 1. Prefer Server Components by default
- Keep components server-side unless they require browser APIs, client state, or event handlers.
- Minimize `"use client"` boundaries.
- Current obvious client components to review:
  - `src/components/Header.tsx`
  - `src/components/ProjectsComponents/ProjectsFilterBar.tsx`

### 2. Do not fetch your own route handlers from the server
- Replace:
  - `src/lib/fetchProjects.ts`
  - `src/lib/fetchOneProject.ts`
- With:
  - direct Prisma-backed server functions such as `src/server/projects/getProjects.ts`
  - direct imports into pages, layouts, metadata generators, and server actions if needed

### 3. Use route handlers only for external consumers
- Keep `src/app/api/**` only if:
  - the portfolio needs public API endpoints
  - a client component must call them from the browser
- Otherwise, delete or reduce them after the Prisma migration.

### 4. Make caching intentional
- Project list:
  - likely `revalidate` based, because portfolio projects do not change every second
- Project detail pages:
  - likely `revalidate` based
- Medium feed:
  - `revalidate` is a good fit
- Avoid blanket `cache: "no-store"` unless real-time freshness is required.

### 5. Keep Prisma server-only
- Prisma client must never leak into client bundles.
- Centralize it in `src/lib/prisma.ts` with a singleton pattern for dev.
- Any file importing Prisma should remain server-only.

### 6. Normalize the domain model
- Replace Mongoose’s flexible shapes with explicit relational structures.
- Current `about` and `details` shapes should be redesigned before generating the final Prisma schema.

## Recommended Data Model Direction

### Project
- `id`
- `title`
- `slug`
- `description`
- `imageUrl`
- `year`
- `featured`
- timestamps

### ProjectDetail
- `id`
- `projectId`
- `key`
- `value`
- optional `sortOrder`

### ProjectSection
- `id`
- `projectId`
- `title`
- `type`
- optional `sortOrder`

### ProjectSectionContent
Use one of these approaches:

#### Option A: JSON column
- Fastest migration
- Best if section content is heterogeneous and editorial
- Good fit for portfolio content

#### Option B: More normalized tables
- Better queryability
- More work now
- More rigid content modeling

Recommendation for this repository: start with JSON for section content, normalize later only if content operations become complex.

## Migration Strategy

## Phase 0. Stabilize before moving
- Create a branch dedicated to modernization.
- Capture current behavior:
  - homepage
  - `/projects`
  - `/projects/[slug]`
  - `/thoughts`
  - `/about`
  - `/now`
  - `/experiments`
- Take screenshots of current UI states.
- Add a basic smoke-test layer before major refactors.

## Phase 1. Upgrade framework dependencies
- The framework upgrade is already present. Preserve the versions declared in `package.json` and resolved in `package-lock.json`, including the matching `eslint-config-next`.
- For any future dependency upgrade, explicitly choose compatible versions rather than reinstalling the historical baseline.
- Re-run:
  - `npm install`
  - `npm run lint`
  - `npm run build`
- Fix breaking changes before touching the database layer.

## Phase 2. Introduce Prisma + PostgreSQL without removing Mongo yet
- Install:
  - `prisma`
  - `@prisma/client`
- Add:
  - `prisma/schema.prisma`
  - `src/lib/prisma.ts`
- Choose database:
  - local Docker Postgres, Supabase, Neon, Railway, or managed Postgres
- Add environment variables:
  - `DATABASE_URL`
- Generate client:
  - `npx prisma generate`

## Phase 3. Design the Prisma schema
- Convert current `Project` and supporting content into relational or semi-structured Postgres models.
- Explicitly decide:
  - what stays queryable columns
  - what becomes JSON
- Create seed data requirements before migration.

## Phase 4. Migrate the data
- Export data from MongoDB.
- Transform documents to Prisma seed input.
- Seed PostgreSQL.
- Validate:
  - slugs
  - dates
  - image URLs
  - category/filter data
  - section rendering

Important:
- Do not delete the Mongoose layer until seeded Postgres data renders correctly in the UI.

## Phase 5. Replace internal HTTP with direct server reads
- Replace server-side `fetch(${NEXT_PUBLIC_BASE_URL}/api/...)` with direct data access functions.
- Create a server module boundary, for example:
  - `src/server/projects/queries.ts`
  - `src/server/thoughts/queries.ts`
- Pages should import queries directly.

Target pattern:

```ts
import { getProjects } from "@/server/projects/queries";

export default async function ProjectsPage() {
  const projects = await getProjects();
  return <ProjectList projects={projects} />;
}
```

## Phase 6. Rework rendering and caching
- Decide per route:
  - fully dynamic
  - ISR/revalidated
  - static
- Likely direction for this portfolio:
  - `/`, `/about`, `/now`, `/experiments`: static or revalidated
  - `/projects`, `/projects/[slug]`: revalidated SSR-oriented content
  - `/thoughts`: revalidated RSS fetch

Possible patterns:
- `export const revalidate = 3600`
- tag-based revalidation later if admin editing is added

## Phase 7. Simplify or remove API routes
- Keep only routes with external value.
- If they are internal-only today, delete them after the pages consume server functions directly.

## Phase 8. Add quality gates
- Add at least:
  - type-safe lint/build checks
  - one smoke e2e layer (Playwright is the most natural fit)
- Minimum smoke tests:
  - homepage renders
  - projects list renders
  - project detail renders
  - thoughts page renders

## Phase 9. Establish the editorial UI foundation
- Use Tailwind CSS 4 and HeroUI 3 as the shared visual layer for application UI.
- Keep the existing portfolio palette and typography through semantic CSS tokens. Use the shared Header Light/Dark toggle, persisting explicit selections in local storage. Without a saved preference, resolve the device preference on initialization; System is not a selectable or persisted mode. Follow ADR-0009.
- Apply the shared content list pattern to every editable collection: Published and Draft filters, card overflow Settings, and drag ordering for published content.
- Keep editorial settings limited to slug, excerpt, cover image, publication date, and homepage featured state. Collection order and featured order are drag-only operations in their corresponding list.
- Introduce TipTap progressively per content domain. Store editable JSON as the source, generate safe HTML for public rendering, and require missing editorial settings after the first canvas save. The approved baseline is the free official TipTap `Simple Editor` template, adapted as a contained editor inside the shared `Content` panel instead of a full-window experience.
- Add owner-only image uploads for cover and inline images, then use HeroUI feedback primitives for save, publish, upload, and error states.
- Migrate Thoughts first; Projects, Experiments, About, and Now adopt the same shell only after their domain-specific editors are defined.

### Editorial Acceptance Target
- Thoughts creation and editing are complete only when the shared editorial shell is in place; TipTap stores a rich document; the document title comes from the first `H1`; the editor uses the official free TipTap `Simple Editor` template within the existing `Content` panel; inline images are inserted from the canvas; cover image defaults from the first document image until manual override; first-save required settings are enforced; and safe rich-text rendering and uploads are complete. This is the acceptance target, not a list of currently missing features; check the live issues for the status of each part.

### Agreed Implementation Order For The Editorial Redesign
- Use GitHub Issues as the execution map for this phase.
- Implement in this order:
  1. `#14` Build shared editorial shell for admin read/edit flows
  2. `#13` Migrate Thoughts to a rich TipTap document model with derived metadata
  3. `#10` Add Cloudinary inline image uploads to the Thought editor
  4. `#11` Render public Thoughts from safe HTML and preserve slug redirects
  5. `#12` Implement the admin list, read, publish, and delete flow for Thoughts
- This order is dependency-driven, not numeric. `#14` unblocks `#13`; `#13` unblocks the remaining Thought-specific work; `#12` should land last because it consumes the shared shell, the rich document model, and the final publish rules.
- Parent issue map:
  - `#9` owns the reusable editorial foundation and is currently represented by sub-issue `#14`.
  - `#3` owns the Thoughts migration and is currently represented by sub-issues `#13`, `#10`, `#11`, and `#12`.

## Suggested Folder Direction After Refactor
```txt
src/
  app/
  components/
  lib/
    prisma.ts
  server/
    projects/
      queries.ts
      mappers.ts
    thoughts/
      queries.ts
  types/
prisma/
  schema.prisma
  seed.ts
```

## Concrete Refactors Expected In This Repo
- Remove `mongoose` dependency
- Remove `src/lib/mongodb.ts`
- Remove or replace:
  - `src/models/Project.model.ts`
  - `src/models/User.model.ts` if no longer needed or migrate it too
- Rewrite:
  - `src/lib/fetchProjects.ts`
  - `src/lib/fetchOneProject.ts`
- Review:
  - `src/app/api/projects/route.ts`
  - `src/app/api/projects/[slug]/route.ts`
- Replace `NEXT_PUBLIC_BASE_URL` internal fetch dependence
- Tighten project types to match Prisma payloads

## Learning Notes: What a Junior Should Internalize
1. In App Router, the best default is server-first, not client-first.
2. A Server Component should usually import data functions directly, not call its own backend over HTTP.
3. SSR does not mean “everything no-store”; it means server-rendered with a deliberate cache strategy.
4. Prisma forces you to think in explicit schemas. That pressure is healthy because it reveals fuzzy data contracts early.
5. Client Components are expensive in architecture terms: extra JS, hydration, and more moving parts. Use them only when necessary.

## Original Migration Sequence (continue only pending steps)
1. Upgrade Next.js and React first.
2. Add Prisma and Postgres infrastructure.
3. Design the schema from current Mongo documents.
4. Seed Postgres with migrated data.
5. Replace internal API fetches with direct server queries.
6. Revisit caching route by route.
7. Add smoke tests.
8. Remove the old Mongo/Mongoose layer.

## Definition of Done
- App runs on the Next.js 16 / React 19 versions declared in `package.json` and resolved in `package-lock.json`
- Prisma is the only ORM in active use
- PostgreSQL is the only primary database
- No Server Component calls internal API routes over HTTP
- `NEXT_PUBLIC_BASE_URL` is not required for internal data access
- Caching/revalidation strategy is documented and intentional
- Core pages render correctly under SSR/revalidation
- Lint and build pass
- A minimal smoke test suite exists

## Continuity Prompt For Smaller/Older Models
Use this prompt at the start of a future session:

> Read `AGENTS.md`, the Current Repository State section of this plan, `CONTEXT.md`, and the relevant ADRs first. Use the current manifests and lockfile for dependency versions; do not restore the historical baseline. Read the live GitHub issue body and comments to identify pending acceptance criteria before implementing. We are continuing an incremental migration to Prisma/PostgreSQL with server-first rendering, not restarting the framework or database setup. Preserve approved UI behavior and avoid adding internal server-to-server HTTP fetches. For UI work, also read `docs/ui-visual-bible.md`; the theme control is Light/Dark with device-based initialization. Treat `#14 -> #13 -> #10 -> #11 -> #12` as the original dependency order and skip closed or completed slices after checking their current state.

## Historical First Iteration Recommendation
This was the original starting recommendation. The framework upgrade is already present; check the live issues and current code before selecting any remaining work:

1. Upgrade Next.js/React dependencies safely.
2. Remove internal server-side HTTP fetching for projects.
3. Replace those reads with temporary server functions still backed by Mongo.
4. Confirm behavior is unchanged.

Reason:
- This isolates framework modernization from data migration.
- It teaches the correct App Router pattern before Prisma enters the codebase.
- It reduces risk and token waste in future sessions.
