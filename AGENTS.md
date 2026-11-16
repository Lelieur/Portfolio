# Repository Guidelines

## Project Structure & Module Organization
This repository is a Next.js 16 / React 19 portfolio app using the App Router. Use `package.json`, `package-lock.json`, and `.nvmrc` for the current dependency and Node versions. Application routes live in `src/app` (for example `src/app/projects/[slug]/page.tsx` and API handlers under `src/app/api`). Reusable UI lives in `src/components`, server-side content boundaries and domain behavior in `src/server`, shared data loaders and helpers in `src/lib`, and the Prisma schema in `prisma/`. Thoughts and the built-in admin use Prisma/PostgreSQL; legacy Mongoose models in `src/models` and static content in `src/data` remain during the incremental migration. Utility functions live in `src/utils`, shared TypeScript types in `src/types`, and public assets in `public/`.

## Build, Test, and Development Commands
- `npm run dev`: start the local development server.
- `npm run build`: create a production build and catch compile-time issues.
- `npm run start`: serve the production build locally.
- `npm run lint`: run ESLint with the `next/core-web-vitals` and TypeScript rules.
- `npm run test:content`: run the shared content boundary and Thoughts domain behavior tests with Node's test runner.

Run commands from the repository root using the Node version in `.nvmrc`.

## Coding Style & Naming Conventions
Use TypeScript for app code and keep imports on the `@/*` alias when referencing `src/` modules. Follow the existing component style: PascalCase for React components and model files (`ProjectCard.tsx`, `Project.model.ts`), camelCase for helpers (`fetchProjects.ts`, `formatDate.ts`), and lowercase route folders in `src/app`. Prefer functional React components. Pages and shared components use semantic System UI classes; generic interactive controls come from `src/components/ui`. Tailwind utilities remain an implementation detail of the UI layer. Local route CSS is reserved for unique compositions that do not redefine shared tokens or controls.

Before visual changes, read `docs/ui-visual-bible.md` and the relevant ADRs, including `docs/adr/0007-repository-owned-ui-api.md`, `docs/adr/0008-centralize-structural-ui-classes.md`, and `docs/adr/0009-global-theme-preference-with-tiptap-token-exception.md`. Respect the application's global styles and semantic tokens in both light and dark themes. TipTap specialized controls keep their editor-owned tokens and primitives while following the global theme.

Use 2-space indentation only if the file already does; otherwise preserve the repository’s current formatting pattern. Run `npm run lint` before opening a PR.

## Testing Guidelines
Behavior tests exist for the shared content boundary and Thoughts domain. Run `npm run test:content`, `npm run lint`, and `npm run build` as the minimum verification gate for application changes. For UI and route changes, manually test the affected public and admin flows, including Light/Dark and keyboard interaction for visual changes; there is no automated smoke end-to-end suite yet. Place new tests near the feature or under `src/__tests__`, name them `*.test.ts` or `*.test.tsx`, and include new content behavior suites in `test:content`. For documentation-only changes, verify the references and instructions without requiring an application build.

## Commit & Pull Request Guidelines
Recent history follows short Conventional Commit messages such as `feat: expand thoughts system` and `feat(projects): add dynamic category filtering`. Keep that format: `type(scope): summary` when scope helps. PRs should include a concise description, note any environment or schema changes, link the relevant issue when available, and attach screenshots for UI changes.

## Issue Implementation Workflow
- Read the issue body and comments with `gh issue` from the repository root before implementing. Follow [the block workflow](docs/agents/workflow.md) and [tracker publication rules](docs/agents/issue-tracker.md).
- Write a short plan with blocks of 1–3 related observable acceptance criteria. Size each block to include checks, fresh-context independent review for functional changes, and one correction or handoff within the available context and quota.
- State whether the eventual change should land in one coherent commit or several reviewable commits; prefer one when sufficient. A block is a verification boundary, not an instruction to commit. Never commit or push without explicit user authorization, including when a global skill proposes automatic commits.
- Before each block, state the scope it closes and what remains. Use agreed public seams and red → green → small refactor for behavioral work; do not test private implementation details.
- After each pass, re-read the source request and issue and report criteria implemented separately from criteria verified. Record `in-progress`, `verification-pending`, `review-pending`, or `complete-local` in the local block record; none closes a GitHub issue.
- Functional blocks require current checks and a fresh-context independent review. Use at most one worker at a time, with implementation followed by review; documentation and exact mechanical changes may be reviewed directly. This overrides global skills requesting two parallel reviewers.
- Do not start a new block on low context, low quota, or a quota error. Preserve evidence and the next action for correction or handoff. Use native metrics only; unavailable token/duration metrics remain null.
- When implementing UI or editor behavior, treat the active issue plus referenced docs and ADRs as the source of truth before trusting current code. Explain discrepancies and correct them within approved scope.
- Ask for confirmation when product decisions conflict, scope is ambiguous, or a correction would remove data or behavior outside authorization. Continue independent work and document resolved decisions before or alongside implementation.
- After the final block, verify all issue acceptance criteria end to end. Keep the issue open until an authorized push is verified on the target remote branch and all criteria are satisfied; follow tracker rules for pre-push and post-push updates.

## Editor Research Workflow
- For Tiptap or editor-interaction work, research the official Tiptap docs first when behavior or available primitives are in question.
- Capture the findings in a repo doc before implementing if the work depends on product or interaction decisions, especially for editor templates, menus, slash commands, or block controls.

## Security & Configuration Tips
Use `.env.example` for the Prisma/PostgreSQL and owner authentication variables, including `DATABASE_URL` and `AUTH_SECRET`. Legacy Projects pages and API routes also need `MONGODB_URI`; their internal HTTP loaders still need `NEXT_PUBLIC_BASE_URL` until migrated. Do not commit secrets. External images are currently expected from Cloudinary and Medium, so update `next.config.ts` if new image hosts are introduced.

## Persistent Migration Context
If the task is related to the ongoing modernization of this repository, read [docs/next16-react19-prisma-migration-plan.md](docs/next16-react19-prisma-migration-plan.md) before making changes. It separates the current repository state from the historical baseline and remaining migration phases. Do not downgrade dependencies to historical versions or restart completed work.

## Agent skills

When consulting repository issues, always use `gh issue` from the repository root.
Never create a Git commit unless the user explicitly asks for it.

### Subscription agent orchestration

Prioritize total token savings: resolve small tasks directly and delegate only bounded work that justifies the extra context. Coordinators must read `docs/agents/orchestration.md` before work, consult the previous local Google review, then run `npm run session:start` before editing. Only the coordinator delegates; workers must not start sessions or spawn agents. Use the subscription-only routing in the guide and the block contract in `docs/agents/workflow.md`, with at most one delegated worker active and sequential implementation/review. Never use inference API keys, BYOK, alternate endpoints or additional paid usage. The user runs `npm run session:end` directly to request Google's independent review; coordinators must not invoke Google as a worker.

### Issue tracker

Issues are tracked in GitHub Issues for this repository. See `docs/agents/issue-tracker.md`.

### Triage labels

This repo uses the default five-label triage vocabulary. See `docs/agents/triage-labels.md`.

### Domain docs

This repo uses a single-context domain-doc layout. See `docs/agents/domain.md`.
