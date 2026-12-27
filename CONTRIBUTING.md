# Contributing to Astraa

You can help by reproducing a bug, improving keyboard navigation, clarifying a command
or contributing a tool. Please follow our [Code of Conduct](CODE_OF_CONDUCT.md).
For potential vulnerabilities, use the [private reporting instructions](.github/SECURITY.md)
instead of a public issue.

## Start with an issue

1. Search [open issues](https://github.com/puri-adityakumar/astraa/issues) and
   [pull requests](https://github.com/puri-adityakumar/astraa/pulls) for related work.
2. If nothing matches, [open an issue](https://github.com/puri-adityakumar/astraa/issues/new/choose).
   For a bug, include the Web or Terminal view, browser, steps, expected result and
   actual result. Use sample data, not real passwords, personal files or private URLs.
3. To work on it, comment with your proposed approach and **wait for assignment before
   starting**. The issue creator has first priority, then the first volunteer.
   Pull requests without an assigned issue are not accepted.

## Set up your fork

Fork [Astraa](https://github.com/puri-adityakumar/astraa/fork) on GitHub. Use
**Node.js 24** and npm with the checked-in lockfile.

Check [upstream branches](https://github.com/puri-adityakumar/astraa/branches) first.
The project convention is to target `development` when it exists. Currently upstream
uses `main`, so the example below branches from `upstream/main`. If `development`
is available, use `upstream/development` instead. Replace `YOUR-USERNAME` with your GitHub login.

```bash
git clone https://github.com/YOUR-USERNAME/astraa.git
cd astraa
git remote add upstream https://github.com/puri-adityakumar/astraa.git
git fetch upstream
git switch --no-track -c fix/units-label upstream/main
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Pick a branch name that describes your change.

### Optional services

Skip configuration for ordinary development. If your change needs an integration,
copy [`.env.sample`](.env.sample) to `.env.local` in a fresh checkout and fill in
only the values you need. Keep credentials server-side and out of commits, logs
and screenshots.

- **Crypto quotes:** `COINGECKO_API_KEY` enables the server-side price lookup.
- **Arcade rankings:** without a database and ticket secret, all six games run in practice mode.

To enable rankings, apply [db/arcade.sql](db/arcade.sql) as the owner of a dedicated
PostgreSQL database. Give the app a separate login with schema usage and only `SELECT`,
`INSERT`, `UPDATE` and `DELETE` on `arcade_scores` and `arcade_redemptions`. Set
`ARCADE_DATABASE_URL` to that login's connection string and `ARCADE_TICKET_SECRET` to
an independent random secret (at least 32 characters). Restart the dev server.

**Upgrading existing rankings:** before rolling out the social form, reapply
`db/arcade.sql` as the owner. It adds a nullable `social` column to `arcade_scores`
without changing existing rows, keys or grants. No backfill is needed. Keep the column
if rolling back the app. The score inside it prevents an older writer’s improvement
from inheriting a previous run’s handle or photo. Old clients can omit `social`.

Only a verified, accepted X submission can trigger a server-side request to
[Unavatar](https://unavatar.io/docs). No key or paid plan is used. Its free quota
is 25 requests per day per IP, shared across callers using the same egress address.
Vercel uses [dynamic outbound IPs](https://vercel.com/docs/networking) by default.
The local limiter and lookup cache are per instance, not a global cap or a reservation
of 25 photos per deployment. Unavatar enforces its own limit; HTTP 429 uses a pixel
avatar. Keep the public attribution link. A missing image or failed lookup leaves the score
intact. The saved thumbnail is served with the board; views, Instagram submissions
and name-only posts never trigger lookups. Test using an isolated local database
and stub photo requests rather than sending anyone’s handle to the provider.

Use a local database for development. On Neon, use a direct owner connection for setup
and a pooled connection for the app. On Vercel, scope the pair above to Production only.
For Preview, use a separate database and secret with `ARCADE_PREVIEW_DATABASE_URL` and
`ARCADE_PREVIEW_TICKET_SECRET`, or leave both unset for practice mode.

For integration tests, set `ARCADE_TEST_DATABASE_URL` in your shell to a separate,
disposable PostgreSQL database whose login can create schemas. Without it, `npm test`
skips the PostgreSQL cases.

**Web Growth** is optional. [db/growth.sql](db/growth.sql) grants `arcade_runtime` read-only
access to one aggregate snapshot in a separate schema via `ARCADE_DATABASE_URL`. Apply it
as the owner after creating the runtime role. An external publisher supplies a UTC ISO
`checkedAt` timestamp with milliseconds and these aggregate maps. Date keys are `YYYY-MM-DD`
in the 28 UTC dates ending on the check date. Omit missing observations.

- `totals`: estimated production visitors since tracking began on Dec 22, 2026, through
  each date. The check date's value is the headline, even at midnight. Use Vercel's
  [count endpoint](https://vercel.com/docs/analytics/web-analytics-api) over the full range,
  not a sum of days or hours. If a reporting limit applies, carry only a verified total
  before the query range and refresh the entire non-overlapping remainder. Never use an
  incomplete range. The graph window limits points, not the coverage of a point.
  [Visitor IDs reset daily](https://vercel.com/docs/analytics#how-visitors-are-determined).
- `days`: daily estimates including the check date. Optional `hours`: observed `00`–`23`
  estimates on that date. Neither substitutes for missing totals in older snapshots.
- Optional `stars` and `contributors`: observed GitHub totals by date.

The app never writes the snapshot or needs an analytics token. Previews, missing data and
snapshots 24 hours old hide Growth.

## Find the code

| If you're changing… | Start here |
| --- | --- |
| A Web tool | [Web routes](app/%28site%29/tools) and its client in [components](components) |
| Tool logic or tests | [lib](lib), alongside the relevant `*.test.ts` files |
| A command or panel | [Terminal commands](lib/terminal/commands) and [Terminal UI](components/terminal) |
| A game | [Game registry](lib/games.ts) and [Arcade routes](app/%28site%29/arcade) |
| Which interface opens | [proxy.ts](proxy.ts) and [Terminal routes](app/terminal) |

### Add or change a tool

1. For a new tool, register its name, description, path and icon in [lib/tools.ts](lib/tools.ts).
   Add `app/(site)/tools/<slug>/page.tsx` with metadata and render the client component.
2. Keep UI state in the client and reusable logic in `lib/<tool>/`. Test the logic,
   including boundary and error cases. Reuse existing [UI primitives](components/ui).
3. For a Terminal command, add the command and tests under `lib/terminal/commands/`,
   register it in the [command registry](lib/terminal/registry.ts) and update the
   [slug lists](lib/terminal/slugs.ts). Keep Web-only tools in the Web-only list.
4. If the command opens a panel, map the same client in
   [panel-clients.tsx](components/terminal/panel-clients.tsx). Use `variant="panel"`
   for the panel and the default page variant for Web. Don't fork shared tool logic.

Use strict TypeScript, double quotes, semicolons and two-space indentation. Match local
patterns for `cn()`, `useReducedMotion()` and [error handling](lib/error-handler.ts).
Keep controls labelled and keyboard accessible. If you use an AI assistant, review its
output and run the same checks as for a hand-written change.

## Check your change

```bash
npm run lint
npm test
npm run build
```

[CI](.github/workflows/ci.yml) runs `npm ci`, `npm test` and `npm run build` on Node.js 20.
For faster iteration use `npm run test:watch`. To try the production build locally,
stop the development server and run `npm start` after building.

- **Shared tools:** check `/`, `/tools` and a tool link in a fresh browser (Web). Choose
  **Switch to Terminal** on the home page, then try the links again. Visit a Web-only page
  and confirm the next shared link still opens Terminal. Run `/legacy` and refresh to verify
  Web stays selected. Check the prompt and panel where applicable.
- **UI changes:** test keyboard navigation, narrow and wide screens, light and dark themes,
  and reduced motion. Include screenshots with sample data.
- **Documentation:** preview the rendered Markdown and check links, anchors and examples.

## Open a pull request

Keep each pull request focused on one issue. Use [Conventional Commits](https://www.conventionalcommits.org/)
for commits and the pull request title, for example:

```text
fix(units): clarify the temperature label
test(json): cover empty input
docs(terminal): explain command completion
```

Use a lowercase type and imperative description, under 72 characters with no final
period. Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`, `ci`, `build`.

Push your branch to your fork (`git push -u origin HEAD`), then open a pull request
against the [upstream base](#set-up-your-fork). Fill in the
[template](.github/pull_request_template.md), link your assigned issue with `Closes #123`,
and describe your checks and any gaps. Address review comments on the same branch and
make sure CI passes. A merge into `main` does not by itself mean a change is live.

For help, ask on the relevant issue or contact [Aditya](mailto:kumar.adityapuri@gmail.com).
See the [MIT License](LICENSE) for the project's terms.
