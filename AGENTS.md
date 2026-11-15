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
- Before implementing a new issue, read the issue and write a short implementation plan.
- The plan must say whether the issue should land in one commit or in multiple coherent commits.
- Only split an issue into multiple commits when each commit closes a clear, reviewable part of the issue.
- Before starting each planned commit, state what part of the issue that commit is meant to close and what will remain open afterwards.
- After implementing a planned commit, re-read the issue and verify that the commit closes exactly the part it was supposed to close.
- Do not propose a commit until that verification is done.
- After each implementation pass, report explicitly whether all acceptance criteria are implemented and verified, separately from the issue's GitHub state.
- If acceptance criteria remain unmet, report what is already done and what still remains before the implementation can be considered complete.
- When the issue can be resolved in one commit, prefer one commit instead of atomizing the history unnecessarily.
- Once all planned commits are done, perform one final issue review and confirm that the acceptance criteria are satisfied end to end.
- Before every `push`, comment on the affected GitHub issues with the validated scope, local commit references, and any remaining work. Keep the issues open and state that the commits are not yet pushed.
- After a successful `push`, verify that the intended commits are present on the target remote branch before updating the issues to describe the published work.
- Close an issue and update related issue state only after the remote check succeeds and all acceptance criteria are verified. If the push fails or work remains, keep the issue open and report what is still pending.
- When implementing UI or editor behavior, treat the active GitHub issue plus the referenced docs and ADRs as the source of truth before trusting the current code.
- If the implementation does not match the approved requirements, explain the discrepancy. When the user's task and approved requirements determine the correction, proceed within the existing authorization.
- Ask for confirmation and wait when product decisions conflict, scope is ambiguous, or the correction would remove data or behavior outside the authorized scope. Continue independent work that does not depend on that decision.
- When confirmation resolves an ambiguous product or interaction decision, document it in the relevant docs before or alongside the implementation.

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

Prioritize total token savings: resolve small tasks directly and delegate only bounded work that justifies the extra context. Coordinators must read `docs/agents/orchestration.md` before work, consult the previous local Google review, then run `npm run session:start` before editing. Only the coordinator delegates; workers must not start sessions or spawn agents. Use the subscription-only routing in the guide, with at most one delegated worker active. Never use inference API keys, BYOK, alternate endpoints or additional paid usage. The user runs `npm run session:end` directly to request Google's independent review; coordinators must not invoke Google as a worker.

### Issue tracker

Issues are tracked in GitHub Issues for this repository. See `docs/agents/issue-tracker.md`.

### Triage labels

This repo uses the default five-label triage vocabulary. See `docs/agents/triage-labels.md`.

### Domain docs

This repo uses a single-context domain-doc layout. See `docs/agents/domain.md`.
