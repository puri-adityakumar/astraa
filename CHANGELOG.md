# Changelog

All notable changes to Astraa are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.1.0] - 2026-12-27

### Added

- Post a qualifying score on any of the six Arcade leaderboards with a public nickname
  in the Name field. A public X or Instagram handle is optional. No login required.
- X profile photos appear when available. Instagram entries, older scores and other
  scores without a photo get custom pixel characters.

## [2.0.1] - 2026-12-26

### Fixed

- The Web home page now shows the estimated visitor total since tracking began, not just
  today’s count. The Growth chart opens on Total. Choose Days or Hours for a breakdown.

## [2.0.0] - 2026-12-24

### Added

- Try a Terminal command on the Web home page. Enter `/calc 6 * 7` to get `42` without switching.
- A skippable welcome tour introduces 2.0 once per browser on the Web or Terminal home page.
- Browse releases by version at `/changelog`.
- All six Arcade games have illustrated icons and leaderboards for qualifying scores.
- Lofi Focus Studio adds the “Night Desk” beat, a visualizer, white, pink and
  brown noise, and an optional Lofi Girl player that loads YouTube only when you choose it.
- The Web home page adds a GitHub star badge in the header and a dedicated Contribute section.

### Changed

- Astraa opens in Web by default and remembers your choice. Select Switch to Terminal on the
  home page, then use `/legacy` or Switch to Web to return. Visiting Arcade keeps your choice.
- The Web home page features a dithered sun, tool previews, interactive tiles and Arcade.
  Tool and game pages have more compact navigation and footers.
- Terminal brings tools, themes and keyboard shortcuts together in one Menu.
- Lofi Focus Studio puts the timer and tasks alongside the music player on wider screens.
- JSON Editor and Markdown Viewer reuse work when editing a document. Terminal defers rendering
  offscreen command history.

### Removed

- The footer no longer links to the external Notion roadmap and changelog.

## [1.2.1] - 2026-12-16

### Added

- Foldout design system across Web, Terminal, and Arcade, including custom illustrated tool marks and refreshed cards.
- Four new arcade games: Wayfinder (maze), Sudoku, Word Search, and local Dino Jump, alongside updated Snake and Memory.
- Interactive theme picker in Terminal for switching color schemes on the fly.

### Changed

- Reworked layouts and controls across Base64, Calculator, Currency, JSON, Lofi Focus Studio, Regex, Snippet Generator, and SQL Formatter.
- Updated the Privacy Policy for clearer disclosure of local storage and external API requests.

### Fixed

- Kept lossy Regex share fragments out of saved local drafts.
- Declined ambiguous bracket literals, extra statements, dollar quotes, and comment delimiters in SQL formatting edge cases.

## [1.2.0] - 2026-12-16

### Added

- Terminal hybrid layout for the JSON Editor.
- Skip-to-content navigation link across both Web and Terminal flavours.
- Server-side `/api/crypto` route for cryptocurrency prices and rate limiting on `/api/stats`.

### Changed

- Retired Sentry telemetry for users while keeping cookieless Vercel Analytics in production.
- Lazy-loaded the memorable passphrase word list, scoped web fonts, sized favicon assets, and pruned unused dependencies and UI components.

### Fixed

- Extended memorable passphrases up to 15 words.
- Fixed calculator readout overflow and non-finite guards, currency wrapping at 768px and dropdown height caps, and long-query wrapping in home search.
- Fixed JSON 320px tabs, tree draft dismissal, and parse depth caps.
- Improved accessibility with a single main landmark on `/privacy`, descriptive labels on JSON editor, Image Resizer, and icon buttons, and accessible mobile headers during toasts.
- Removed dead "Coming Soon" links on unpublished games.

### Security

- Added Content-Security-Policy (CSP) and HSTS response headers.
- Kept generated passwords excluded from session replay and telemetry.

## [1.1.2] - 2026-10-21

### Added

- Terminal flavour as the default interface for `/` and `/tools/*`, featuring slash commands, side rails, inline results, tool panels, `/config`, and an embedded Terminal Browser command.

### Changed

- Unified Web and Terminal tool views around one shared client component per tool.
- Gated production deploys on version increments in `package.json`.

### Fixed

- Fixed Calculator parentheses, percent, and negative-number handling.
- Added browser-safe SHA-3 hashing via `@noble/hashes` and stricter Base64 validation.
- Added a hard timeout to the Regex Web Worker to prevent ReDoS freezes.
- Fixed Markdown dropped image uploads, export filenames, JSON edge-case keys, and Dino, Snake, and Memory game state bugs.
- Improved IndexedDB fallback storage, error-handler sanitization, WebGL landing cleanup, and reduced-motion hydration.

## [1.1.0] - 2026-05-18

### Added

- Viewer-first Markdown Editor with drag-and-drop, recent-files sidebar, fullscreen mode, `.md` / `.html` / PDF export, and lazy-loaded Shiki code highlighting, KaTeX math, and Mermaid diagrams.

### Fixed

- Escaped document titles in exported HTML files to prevent XSS.
- Reset view mode when switching files and fixed mobile sidebar sheet mounting.

## [1.0.6] - 2026-04-19

### Added

- Vitest unit test suite covering calculator, hash, password, unit conversion, and error handling utilities.
- GitHub Actions CI workflow and pull request template.

### Changed

- Migrated ESLint configuration to Next.js 16 flat config.

## [1.0.5] - 2026-04-19

### Added

- Search engine verification, PWA web manifest, structured data, custom 404 page, and data transparency documentation in the Privacy Policy.

### Changed

- Compressed static image assets and refined SEO metadata across tool pages.

## [1.0.4] - 2026-02-12

### Added

- Full keyboard input support for the Scientific Calculator.

### Changed

- Refactored calculator and shared components for better readability and runtime performance.

## [1.0.3] - 2026-01-18

### Added

- Image Resizer, JSON, SQL, and Text tool pages.
- Homepage stats bar displaying visitors, GitHub stars, and contributors.
- Persisted activity tracking store, shared toast notifications, and clipboard utilities.

## [1.0.1] - 2026-01-06

### Added

- Initial public launch of Astraa with core browser utilities, games, and contributor documentation in `CONTRIBUTING.md`.
