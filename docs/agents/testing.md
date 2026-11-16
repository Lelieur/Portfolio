# Local verification

Use the Node version in `.nvmrc` and install the lockfile with `npm ci` (npm 12 may need a command-scoped `--allow-remote=all` for registry tarball dependencies; inspect lockfile origins first). Generate Prisma with `npm run prisma:generate` and the development environment loaded.

## Dedicated PostgreSQL

Put `TEST_DATABASE_URL` in ignored `.env.test.local`; the database name must end in `_test` and use the public schema. Do not copy production credentials into test artifacts or use the application's database. For this workstation, a separate `portfolio_test` database was created beside local development `portfolio`; its URL is not versioned.

`npm run test:integration` applies the checked-in Prisma schema to that database without reset or `--accept-data-loss`, then tests the real content boundary. Missing configuration, connection or schema preparation fails the command. The database user needs schema creation permissions. Fixtures have unique identifiers and cleanup only their own rows; interrupted runs may leave fixtures in this dedicated database.

## Browser smoke

Install Chromium once with `npx playwright install chromium`, then run `npm run test:e2e`. The runner loads `.env.test.local`, validates its dedicated database, prepares the schema, and supplies that URL and a temporary authentication secret to its own production server on port 3100. An occupied port fails rather than reusing an existing app. The command includes the production build; do not repeat that build without new changes or a specific concern.

The smoke uses the full headless Chromium channel, one worker and no retries. It covers owner authentication, a private draft saved through the editor, publication, private changes after publication, unpublish, device Light/Dark initialization, keyboard toggle and persistence. Images use `/favicon.png`; no external upload service is involved. Browser artifacts in `test-results/` and `playwright-report/` remain ignored. The smoke is not a complete accessibility, responsive or WCAG audit.

## Gates and dependency updates

- Application: `npm run test:content`, `npm run lint`, `npm run build`; integration/browser commands when persistence or editorial flows are affected.
- Tooling: `npm run test:orchestration`, `npm run test:test-db`, lint.
- Documentation: verify references and consistency.

The subscription workflow uses sequential independent block review before local completion. Google session review remains user-triggered.

The November dependency refresh keeps compatible major versions: Next 16, React 19, Prisma 7 stable, TipTap 3 and Auth.js 5 beta. TypeScript 5, ESLint 9, Mongoose 8 and dotenv 17 receive compatible updates; their major migrations are separate work. Prisma's `latest` RC and Auth.js's older stable major are not upgrade targets. Nine moderate transitive audit advisories remain; automatic force fixes would require incompatible changes or a downgrade and were not applied.
