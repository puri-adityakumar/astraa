# Astraa project guidelines

## Local checks

- Use Node.js 24 and npm. Run `npm ci` and `npm run dev`. Core tools need no secrets.
- Before submitting, run `npm run lint`, `npm test` and `npm run build`.
  Use `npm run test:watch` while developing and `npm start` to serve a production build.
- Keep Vitest tests beside the logic in `lib/`. Cover boundary cases and failures.
- For UI work check keyboard access, mobile and desktop, both themes and reduced motion.
  Verify shared tools in both Web and Terminal. Check examples and links for docs changes.

## Where changes belong

- Next.js server pages in `app/(site)/` supply metadata and render clients from `components/`.
  Put reusable logic and types in `lib/`. Register tools in `lib/tools.ts` and games in
  `lib/games.ts`. Keep existing public URLs and saved data compatible.
- `proxy.ts` defaults to Web on `/`, `/tools` and shared tool routes. Only
  `astraa_flavour=terminal` selects Terminal. **Switch to Terminal** on the Web home page
  and Terminal's `/legacy` command or **Switch to Web** save the choice (`terminal` or
  `legacy`). Web-only pages like Arcade, Image, Markdown, Snippet and Music never change it.
- Add commands with tests under `lib/terminal/commands/`. Update `registry.ts` and
  `slugs.ts` in `lib/terminal/`. Keep command history in memory and Terminal UI in
  `components/terminal/`. For panels, map clients in `panel-clients.tsx` and use
  `variant="panel"`. Share logic with Web instead of copying it into a second implementation.
- Persist preferences through Zustand and `createZustandStorage()` in `lib/stores/`.
  Respect the IndexedDB fallback to localStorage and plan migrations for schema changes.
- Keep secrets server-side, sanitize errors and never log user content. Optional services
  must degrade gracefully; see [Contributing](CONTRIBUTING.md#optional-services).
  Sentry is intentionally disabled. Preserve its commented setup and retirement tests.

## Code and UI

- Use strict TypeScript, `unknown` over `any`, explicit public return types, double quotes,
  semicolons, two spaces, trailing commas and a 100-character line limit.
- Use kebab-case filenames, PascalCase components and types, camelCase functions and
  UPPER_SNAKE_CASE constants. Order imports: external, internal utilities, components, types.
- Reuse `components/ui/`, `cn()` and semantic Tailwind colors. Use semantic controls,
  accessible labels, 44px touch targets, visible focus and `useReducedMotion()`.
- Use `getUserFriendlyError()` and `logError()` from `lib/error-handler.ts`.
  Lazy-load heavy dependencies and keep user inputs safe to render.

## Pull requests

- Wait for issue assignment before starting. Keep the change focused and link the issue.
- Use Conventional Commits for commits and PR titles. Target `development` when available,
  otherwise `main`. See [Contributing](CONTRIBUTING.md) for the full workflow.
- Releases use `release(vX.Y.Z): merge development to main`. Do not bump versions for chores.
