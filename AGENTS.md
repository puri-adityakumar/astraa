# Astraa Project Guidelines

## Commands

```bash
npm run dev        # Start development server (http://localhost:3000)
npm run build      # Production build
npm start          # Start production server
npm run lint       # Run ESLint (flat config, eslint.config.mjs)
npm test           # Run unit tests (Vitest)
npm run test:watch # Run tests in watch mode
```

**Testing**: Unit tests cover pure utility functions in `lib/` (calculator, hash, password, unit conversions, error handler). Test files are co-located (e.g., `lib/calculator/calculator-utils.test.ts`). Run `npm test` before committing changes to these modules. CI runs tests and build on every PR.

## Architecture

**Core pattern**: Server component pages render client components:
- `app/tools/[tool]/page.tsx` → exports metadata, renders client component
- `components/[tool]/[tool]-client.tsx` → `"use client"` directive, UI logic
- `lib/[tool]/` → pure logic, utilities, types (no React)

**State**: Zustand stores in `lib/stores/` (UserPreferences, ToolSettings, ActivityTracking) persisted via IndexedDB with localStorage fallback. Context: ToolsContext (`lib/tools-context.tsx`), ActivityProvider (`lib/activity-tracker.tsx`).

**External APIs**:
- CoinGecko (`lib/crypto-data.ts`): Crypto prices
- Currency APIs (`lib/api.ts`): Exchange rates with fallback
- Upstash Redis (`proxy.ts`): Visitor counting, Node runtime — may import from `lib/`; missing env means skip counting

**Terminal flavour**: The default interface for `/` and `/tools/*`; the classic UI is "Legacy" (`/explore`, `/privacy`, `/games` are always legacy; `/contribute` 308-redirects to the `#contribute` section of the legacy home). `proxy.ts` at the root (Node runtime — replaced `middleware.ts`) routes on the `astraa_flavour` cookie: absent or non-`legacy` rewrites `/`, `/tools` and registered `/tools/<slug>` to `app/terminal/**` (address bar unchanged); `legacy` serves `app/(site)/**`. It also 308-redirects direct `/terminal*` hits and runs the visitor counter.

- `lib/terminal/` is the pure command layer (registry, parse, `commands/<name>.ts`, themes, cookies); panels mount existing tool clients with `variant="panel"`; only the cookies `astraa_flavour` and `astraa_term_theme` persist (command history is memory-only).
- **Adding a terminal command**: create `lib/terminal/commands/<name>.ts` (+ test) → register in `lib/terminal/registry.ts` → add the slug to `lib/terminal/slugs.ts` → map it in `components/terminal/panel-clients.tsx` and give the client `variant?: "page" | "panel"`.

**Two flavours, one component**: every tool UI is a single client component rendered by both flavours — the legacy page (`app/(site)/tools/<slug>/page.tsx`) renders it with `variant="page"` (the default) and the terminal panel mounts the same component with `variant="panel"`. A change to a tool client or its `lib/<tool>/` logic therefore reaches both flavours from one edit — never duplicate work into a flavour-specific copy.
- Guard flavour-specific tweaks inside a shared client with the `variant` prop so the other rendering stays unaffected.
- Terminal-only concerns (slash commands, panel chrome, terminal themes) stay in `lib/terminal/` and `components/terminal/` and must not leak into `app/(site)/**`.
- After touching a shared client, verify both renderings: the terminal panel and the legacy page (sidebar's "Legacy UI" switch or the `astraa_flavour=legacy` cookie).

**Registry**: Tools in `lib/tools.ts`, games in `lib/games.ts`.

## TypeScript Configuration

- Strict mode with `noUnusedLocals`, `noImplicitReturns`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`
- Path aliases: `@/components`, `@/lib`, `@/hooks`, `@/app`, `@/types`
- Prefer `unknown` over `any`; explicit return types for public functions

## Code Style

**Formatting**: Always use **double quotes**, **semicolons**, **2-space** indentation, **trailing commas** in multi-line objects/arrays, max 100 character line length.

**Import Order**:
```typescript
// 1. External libraries
import { useState } from "react"
import { motion } from "framer-motion"
// 2. Internal utilities
import { cn } from "@/lib/utils"
// 3. Components
import { Button } from "@/components/ui/button"
// 4. Types
import type { Tool } from "@/lib/tools"
```

## Naming Conventions

- **Components**: PascalCase (`PasswordGenerator`, `HashOutput`)
- **Functions/Variables**: camelCase (`generatePassword`, `handleClick`)
- **Constants**: UPPER_SNAKE_CASE (`TOAST_LIMIT`, `ANIMATION_CONFIG`)
- **Types/Interfaces**: PascalCase (`Tool`, `PasswordResult`)
- **Files**: kebab-case (`password-generator.tsx`, `hash-utils.ts`)

## Tool/Game Page Pattern

```typescript
// app/tools/my-tool/page.tsx
import type { Metadata } from "next"
import { MyToolClient } from "@/components/my-tool/my-tool-client"

export const metadata: Metadata = {
  title: "Tool Name",
  description: "150-160 char description for SEO.",
  keywords: ["relevant", "keywords"],
  openGraph: {
    title: "Tool Name",
    description: "Short OG description.",
    url: "/tools/my-tool",
    images: ["/assets/astraa_banner.jpg"],
  },
  twitter: {
    card: "summary",
    title: "Tool Name",
    description: "Short Twitter description.",
  },
  alternates: {
    canonical: "/tools/my-tool",
  },
}

export default function MyToolPage() {
  const lastUpdated = new Date().toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <>
      <MyToolClient />
      <p className="text-xs text-muted-foreground text-center mt-4">
        Last updated: {lastUpdated}
      </p>
    </>
  );
}
```

## Styling

- Use `cn()` from `@/lib/utils` for conditional className merging
- Tailwind class order: layout → spacing → sizing → typography → colors/backgrounds → borders → effects → states → responsive
- Fluid typography: `text-fluid-base`, `text-fluid-xl`
- Responsive breakpoints: `xs:475px`, `sm:640px`, `md:768px`, `lg:1024px`, `xl:1280px`
- Glass morphism: `glass`, `glass-hover` classes
- Colors: HSL semantic variables (`background`, `foreground`, `primary`, `muted`, `border`)

## Error Handling

```typescript
import { getUserFriendlyError, logError } from "@/lib/error-handler"
try {
  await riskyOperation()
} catch (error) {
  const details = getUserFriendlyError(error)
  toast({ title: details.title, description: details.message, variant: "destructive" })
  logError(error, { context: "additional context" })
}
```

- Error boundaries: global (`app/global-error.tsx`), page-level (`app/error.tsx`)
- Telemetry: Vercel Analytics mounted in `app/layout.tsx` (production only, cookieless). Sentry retired (issue #105): the client (`instrumentation-client.ts`), server (`sentry.server.config.ts`), and edge (`sentry.edge.config.ts`) setups are commented out, not deleted — restore by uncommenting them.

## Animations

```typescript
import { motion } from "framer-motion"
import { fadeInUp, staggerContainer } from "@/lib/animations/variants"
import { useReducedMotion } from "@/lib/animations/hooks"

export function AnimatedComponent() {
  const shouldReduce = useReducedMotion()
  return (
    <motion.div variants={shouldReduce ? {} : fadeInUp} initial="hidden" animate="show">
      {/* content */}
    </motion.div>
  )
}
```

## Accessibility

- Minimum touch targets: 44px (`min-h-touch`, `min-w-touch`)
- Use semantic HTML (`<button>`, `<input>`, `<label>`)
- Use `aria-label` for icon-only buttons
- Always check `useReducedMotion()` before animating

## Feature Spec Review Checklist

Before turning a design/spec into an implementation plan, walk through these checks. Treat any "no" as either a gap to fix in the spec or a deliberate, documented decision in an "Out of scope" section.

### Project alignment
- Server page → client component pattern (`app/tools/[name]/page.tsx` → `components/[name]/[name]-client.tsx` → `lib/[name]/*`)
- Global state lives in `lib/stores/[name].ts` using Zustand + `createZustandStorage()`
- Tool registered in `lib/tools.ts` (or game in `lib/games.ts`) with `name`, `description`, `path`, `icon`, optional `wip`
- Metadata uses `"Tool Name | astraa"` title format
- Errors funnel through `getUserFriendlyError()` and `logError()` from `@/lib/error-handler`
- File/function/component names follow casing conventions (kebab-case files, PascalCase components, camelCase functions)
- Tailwind class order respected, classes composed via `cn()`

### Design uniformity
- Layout matches other tools — centered card (`max-w-2xl mx-auto`) is the default; any divergence is justified in the spec
- Reuses `components/ui/*` primitives before introducing new ones
- Includes heading + tagline + "All processing happens locally in your browser" line where applicable
- Animations use `lib/animations/variants.ts` and `useReducedMotion()`
- Dark/light follows `next-themes` and HSL semantic tokens
- Changes relevant to both flavours are made once in the shared tool client (branching on `variant` when needed) and verified in both renderings, not copied per flavour

### UX coverage
- Empty state, loading state, error states are all specified
- Mobile / small-screen behavior is specified — layout works below `640px`
- Keyboard shortcuts enumerated
- Focus management on state changes specified
- Behavior on navigation/refresh mid-edit (unsaved data) specified
- Destructive actions gated by confirmation

### Accessibility
- Touch targets ≥ 44px (`min-h-touch`/`min-w-touch`)
- `aria-label` on icon-only buttons
- Semantic HTML, every action keyboard-reachable
- Animations respect `useReducedMotion()`
- Dynamic content handled for screen readers (live regions, focus moves)

### Security / data
- User-supplied content rendered safely (no untrusted HTML)
- Upload/storage size limits set
- Data persisted only locally unless explicitly designed for sync
- Sensitive data sanitized before logging

### Performance / bundle
- Heavy dependencies (>100KB) dynamic-imported and justified
- Initial route bundle impact assessed
- Hot-path renders debounced where appropriate

### Complexity
- Would a smaller v1 still hit the goal?
- Each component does one thing
- Abstractions earn their cost

### Testing
- Pure logic in `lib/` has unit tests, including boundary conditions
- Manual verification checklist exists for UI behaviors not covered by units

### Storage / migration
- Schema version recorded and migration path planned (`lib/stores/migration.ts`)
- Caps on stored data prevent quota issues
- Fallback behavior when storage unavailable

### Observability
- Tool usage tracked via `updateToolUsage(toolId)`
- Vercel Analytics for product telemetry (Sentry retired: commented out)
- Errors logged with enough context to debug

### Out-of-scope clarity
- What's NOT being built is explicit, so deferred work is distinguishable from forgotten work

## Git Workflow

- PRs must target `development` branch
- Must be assigned to an issue before submitting PR
- Use Conventional Commits: `feat(scope): description`, `fix(scope): description`
- Commit types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`, `ci`, `build`
- Release format: `release(vX.Y.Z): merge development to main`
