# API Documentation

External API integrations and server actions used in Astraa.

## Table of Contents

- [Overview](#overview)
- [Currency Exchange API](#currency-exchange-api)
- [Cryptocurrency API](#cryptocurrency-api)
- [Lorem Ipsum Generator (Local)](#lorem-ipsum-generator-local)
- [Redis (Upstash)](#redis-upstash)
- [Error Handling](#error-handling)

## Overview

Astraa uses external APIs for live data. API calls are made client-side, through internal route handlers, or via server actions.

```mermaid
graph LR
    Client[Browser]
    Currency[Currency API]
    Crypto[CoinGecko API]
    CryptoRoute[/api/crypto-price/]

    Client --> Currency
    Client --> CryptoRoute
    CryptoRoute --> Crypto
```

`/api/stats` serves home visits and GitHub data. `/api/presence` records a visible
visit and returns daily and recent counts. `/api/crypto-price` serves cryptocurrency
prices using the server-only CoinGecko credential. Arcade rankings are described below.

## Currency Exchange API

Real-time fiat currency conversion rates.

### Primary API

**Endpoint:** `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/{currency}.json`

**Method:** `GET`

**Rate Limits:** Unlimited (CDN-based)

### Usage

```typescript
import { getExchangeRate } from "@/lib/api"

// Get exchange rate from USD to EUR
const rate = await getExchangeRate("USD", "EUR")
// Returns: 0.92 (example)

// Convert amount
const amount = 100
const converted = amount * rate
// Returns: 92.00
```

### Implementation

```typescript
// lib/api.ts
export async function getExchangeRate(from: string, to: string): Promise<number> {
  const response = await fetch(
    `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${from.toLowerCase()}.json`
  )

  if (!response.ok) {
    throw new Error("Failed to fetch rates")
  }

  const data = await response.json()
  return data[from.toLowerCase()][to.toLowerCase()]
}
```

### Response Format

```json
{
  "date": "2024-01-15",
  "usd": {
    "eur": 0.92,
    "gbp": 0.79,
    "jpy": 148.50
  }
}
```

### Fallback API

**Endpoint:** `https://api.exchangerate-api.com/v4/latest/{currency}`

Used automatically when the primary API fails.

```typescript
// Automatic fallback in getExchangeRate()
try {
  // Primary API call
} catch (error) {
  // Falls back to exchangerate-api.com
  const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${from}`)
  const data = await response.json()
  return data.rates[to]
}
```

## Cryptocurrency API

Real-time cryptocurrency prices via CoinGecko, proxied through this app so the
provider credential never reaches the browser.

### Browsing

`components/currency/crypto-converter.tsx` calls `getCryptoPrice()` from
`lib/api.ts`. That client helper requests the same-origin route
`/api/crypto-price`; it never talks to CoinGecko directly and holds no key.

```typescript
import { getCryptoPrice } from "@/lib/api"

// Get Bitcoin price in USD
const price = await getCryptoPrice("bitcoin", "USD")
// Returns: 45000.00 (example), or null when no price is available

// Get Ethereum price in EUR
const ethPrice = await getCryptoPrice("ethereum", "EUR")
```

### Server route

**Endpoint:** `/api/crypto-price` — `app/api/crypto-price/route.ts`
**Method:** `GET`

**Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `crypto` | string | Cryptocurrency ID from `lib/crypto-data.ts` (e.g., `bitcoin`) |
| `currency` | string | Fiat ISO code from `lib/currency-data.ts` (e.g., `USD`) |

Only one catalog pair per request is accepted: `lib/currency/pair.ts` rejects
anything outside the two catalogs, so caller input never reaches the provider as
a free-form id or a URL. Responses are cacheable for 60 seconds
(`s-maxage=60`), which caps provider lookups per pair.

**Responses:**

| Status | Body | Meaning |
|--------|------|---------|
| `200` | `{ "price": 45000 }` | Price, or `{ "price": null }` when the pair has none |
| `400` | `{ "error": "invalid_pair" }` | Missing or non-catalog `crypto` / `currency` |
| `502` | `{ "error": "price_unavailable" }` | The provider call failed |
| `503` | `{ "error": "price_unavailable" }` | `COINGECKO_API_KEY` is not configured |

`503` is the fail-safe path: without a key the route makes no provider request
and never falls back to a built-in credential.

### Configuration

Set the server-only `COINGECKO_API_KEY` (`x-cg-demo-api-key`) in the
environment. It must never be prefixed with `NEXT_PUBLIC_`; the value is read in
`lib/currency/coingecko.ts`, which only route handlers import. See
`.env.sample`.

### Provider Response Format

```json
{
  "bitcoin": {
    "usd": 45000.00
  }
}
```

The route reduces that payload to `{ "price": number | null }` before it reaches
the browser.

### Supported Cryptocurrencies

| ID | Name |
|----|------|
| `bitcoin` | Bitcoin (BTC) |
| `ethereum` | Ethereum (ETH) |
| `tether` | Tether (USDT) |
| `binancecoin` | BNB |
| `solana` | Solana (SOL) |

Full list in `lib/crypto-data.ts`.

## Lorem Ipsum Generator (Local)

Placeholder text is generated locally in the browser — no API call is made.

### Usage

```typescript
import { generateLorem } from "@/lib/text/lorem"

// 50 words starting with the classic opener
const text = generateLorem({ count: 50, unit: "words" })

// 3 paragraphs without the opener
const text = generateLorem({
  count: 3,
  unit: "paragraphs",
  startWithLorem: false
})
```

### Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `count` | number | Number of units to generate |
| `unit` | `"words" \| "sentences" \| "paragraphs"` | Generation unit |
| `startWithLorem` | boolean (optional) | Start with "Lorem ipsum dolor sit amet" (default true) |

Limits: 1–1000 words, 1–100 sentences, 1–20 paragraphs. The same generator backs the `/text` terminal command and the `/tools/text` page.

## Arcade rankings (PostgreSQL)

All six Web games work locally without a database. To enable public rankings use a
dedicated PostgreSQL database per environment. Apply `db/arcade.sql` once with `psql`
as the schema owner (the script is idempotent). Give the runtime role only SELECT,
INSERT, UPDATE and DELETE on `arcade_scores` and `arcade_redemptions`. Configure these
server-only variables in `.env.local` or your deployment secret store, then restart:

- `ARCADE_DATABASE_URL`: a PostgreSQL connection URI. Use TLS and a pooled endpoint on
  hosted deployments. The driver allows four connections per instance.
- `ARCADE_TICKET_SECRET`: an independent random secret, e.g. `openssl rand -hex 32`.
  Keep it consistent across replicas. Rotating it invalidates outstanding tickets.

### Neon Free on Vercel

1. Create a dedicated database near the Function region. Use an empty, independent
   database for Preview, **not** a branch containing production data or credentials.
   Leave Preview unconfigured for practice-only play. Never give preview builds
   production secrets, including generic integration variables such as `DATABASE_URL`.
2. Using the Neon SQL Editor as owner or `psql` on the **direct** owner connection,
   run `db/arcade.sql` in each database. Create a separate, non-owner login without
   elevated roles (for example `CREATE ROLE arcade_runtime LOGIN;` then `\password
   arcade_runtime` in `psql`). As owner, grant access and bound queries:

   ```sql
   GRANT USAGE ON SCHEMA public TO arcade_runtime;
   GRANT SELECT, INSERT, UPDATE, DELETE ON arcade_scores, arcade_redemptions TO arcade_runtime;
   ALTER ROLE arcade_runtime SET statement_timeout = '4s';
   ```

3. Select the runtime role and **pooled** endpoint in Neon Connect. Copy the URI
   with hostname `ep-…-pooler.…neon.tech` to `ARCADE_DATABASE_URL`, and generate
   `ARCADE_TICKET_SECRET` separately. Set both as sensitive **Production-only**
   Vercel variables. Never prefix them with `NEXT_PUBLIC_`. For non-production
   Vercel deployments, only `ARCADE_PREVIEW_DATABASE_URL` and
   `ARCADE_PREVIEW_TICKET_SECRET` are read; scope these to Preview only.
   Local `next dev` uses the ordinary pair with a local database in `.env.local`.
4. On the next authorized deployment, verify an empty board (`GET /api/games/snake`
   returns `[]`), post a qualifying run through Arcade and refresh from a second
   session. Check Runtime Cache and Neon query metrics, not just HTTP status.

For Neon, the app requires a pooled host and replaces URL options with
`sslmode=verify-full` for certificate and hostname verification. Postgres.js
doesn't implement libpq's `channel_binding` option; see [Neon's TLS guidance](https://neon.com/docs/connect/connect-securely).
Use the role timeout above rather than sending unsupported startup parameters through
[transaction pooling](https://neon.com/docs/connect/connection-pooling). There are
no session-level locks, named prepared statements, automatic migrations or keep-warm jobs.

### Ranking requests

`/api/games/{game}` accepts `snake`, `dino`, `wayfinder`, `memory`, `sudoku` and
`word-search`. The `/arcade/pacman` page uses the `wayfinder` leaderboard.

- GET: returns up to nine `{name, score}` entries descending, oldest first on ties.
  Reads never write to PostgreSQL. HTTP responses are `no-store`.
- POST the JSON string `"start"`: returns a signed, game-specific one-hour `{id, seed}`
  without touching PostgreSQL. There are no per-move requests.
- POST `{id, name, moves}`: replays the round on the server and returns `{accepted,
  leaders}`. No client scores are trusted. Names are public, case-insensitive and not
  reserved. Only improvements or qualifying newcomers are written. A tie at ninth
  cannot displace the incumbent. A transaction lock per game serializes submissions.
  An accepted ticket remains spent even when the corresponding score is displaced.
  Expired receipt IDs are swept on accepted submissions. No move history is stored.

Requests have a per-instance rate limit. Missing configuration returns 503; play can
continue in practice mode. Existing Redis visitor statistics are independent of these
games. Do not point non-production builds at the production scoreboard.

### Cache behavior

- On Vercel, regional [Runtime Cache](https://vercel.com/docs/runtime-cache) shares
  public standings (even `[]`) across workers for up to **five minutes** per
  environment, database and game. No extra service or visitor KV credentials.
  Neither tickets nor submissions are cached. No polling or warming.
- A miss publishes a random generation **before** reading SQL. Snapshots live
  under that generation. An accepted commit deletes the regional pointer and
  expires its tag across regions. Older reads can finish but cannot restore the
  deleted pointer. Concurrent writers only invalidate; they never publish an
  out-of-order snapshot. The next miss fetches the authoritative board.
- Each worker coalesces reads and checks the shared generation before reusing a
  local result. Competing workers recheck a missing snapshot once after 250 ms.
  This is not a distributed lock: slow cold starts, eviction or separate regions
  can cause extra SELECTs. Cache operations have a 400 ms budget per stage.
- Off Vercel or on cache failure, workers use a 15-second local cache. GETs
  discard SQL results arriving after 4.5 seconds. Failed reads back off for
  five seconds via a separate key so a late failure cannot replace a valid board. Cache
  failures cannot roll back a committed score. Regional invalidation is eventual;
  if lost, other workers can show an old board until its generation expires.
  The locked submission transaction always checks PostgreSQL, not cached ranks.

For integration tests, set `ARCADE_TEST_DATABASE_URL` to a separate disposable
PostgreSQL database with permission to create schemas. `npm test` then also runs
the concurrent ranking tests against all six boards in an isolated temporary schema.
Without that variable only the PostgreSQL integration cases are skipped.

## Redis (Upstash)

Server-side data persistence using Upstash Redis.

### Configuration

**Provider:** [Upstash](https://upstash.com)

**Package:** `@upstash/redis` (Vercel KV compatible)

**Authentication:** Environment variables

```bash
# .env.local
KV_REST_API_URL=your_redis_url
KV_REST_API_TOKEN=your_redis_token
```

Use a **read/write** Redis REST token, not a read-only token or a Vercel API token.
Scope both server variables to Production. Vercel previews skip Redis; use a separate
disposable store for local tests, never production credentials. No schema, scheduler,
Neon connection or Vercel Analytics access is needed.

### Usage

- `POST /api/presence`: same-origin, `X-Astraa-Presence: 1`, no body or referrer.
  A visible Web or Terminal tab checks in on mount or return and every two minutes,
  also refreshing at UTC midnight. Browsers without Web Locks skip check-ins rather
  than risk counting simultaneous fresh tabs as separate visitors.
  `astraa:presence` in localStorage caches only the public response and refresh time,
  not a visitor identifier. Hidden tabs stop. Without storage, checks may be more frequent.
- A successful check-in returns `{ today, active }` with `private, no-store`.
  A random, HttpOnly, same-site cookie scoped to `/api/presence` identifies a browser
  for the UTC day. One Redis Lua script updates a daily sorted set of hashed IDs and
  last-seen times, counts members and counts scores newer than five minutes ago.
  Until 00:05 UTC it also checks yesterday's set and removes returning members from it
  to avoid double counting. Both the old cookie and key expire at that cutoff.
  These are estimates of visible browsers, not people or proof of interaction. Clearing
  cookies, blocked storage, non-JS clients and automated traffic can affect counts.
- No configuration: `204` and no timer. Failed provider: `503`; rate limited: `429`.
  Unavailable counts are hidden, never replaced with a zero or a generated number.
  Only the Web landing page displays the two counters.
- `GET /api/stats` independently serves five-minute GitHub data. The older `visitors`
  home total still uses `proxy.ts` and the 24-hour `astraa_visited` cookie. Its read
  is cached for a minute per worker, including failures (`null`), with a shared cap
  of 30 fills per minute. Both endpoints allow 30 requests per minute per client per
  worker, using a temporary keyed hash in memory. This is not a global abuse guarantee.

### Budget

[Upstash Free](https://upstash.com/docs/redis/overall/billing) currently lists
500,000 commands/month, 250 MB storage and 10 GB bandwidth. Each check-in costs one
REST round trip but **five** commands (`EVAL` plus four calls), six or seven during
the midnight overlap. At 30 check-ins/hour that is roughly 150 commands per visible
browser-hour, before the older home total, rate limits and other uses of the database.
Monitor the shared quota. Exhaustion hides counts; a free database does not imply
unlimited capacity. No polling jobs run on the server.

## Error Handling

### API Error Pattern

```typescript
import { getUserFriendlyError, logError } from "@/lib/error-handler"
import { useToast } from "@/components/ui/use-toast"

export function CurrencyConverter() {
  const { toast } = useToast()

  async function handleConvert() {
    try {
      const rate = await getExchangeRate(from, to)
      setResult(amount * rate)
    } catch (error) {
      const details = getUserFriendlyError(error)
      toast({
        title: details.title,
        description: details.message,
        variant: "destructive"
      })
      logError(error, { context: "currency-conversion", from, to })
    }
  }
}
```

### Error Response Format

```typescript
interface ErrorDetails {
  title: string      // User-friendly title
  message: string    // User-friendly description
  code?: string      // Error code for debugging
}
```

### Network Error Handling

```typescript
// Automatic retry with fallback
export async function getExchangeRate(from: string, to: string) {
  try {
    // Primary API
    return await fetchPrimaryAPI(from, to)
  } catch (error) {
    console.error("Primary API failed:", error)
    try {
      // Fallback API
      return await fetchFallbackAPI(from, to)
    } catch (fallbackError) {
      console.error("Fallback API failed:", fallbackError)
      throw new Error("Failed to fetch exchange rate")
    }
  }
}
```

### Rate Limiting

| API | Rate Limit | Strategy |
|-----|-----------|----------|
| Currency API (CDN) | Unlimited | - |
| CoinGecko | 10-30 req/min | Demo key |

### Environment Variables

```bash
# .env.local
NEXT_PUBLIC_ENV=dev
KV_REST_API_URL=your_redis_url
KV_REST_API_TOKEN=your_redis_token
# SENTRY_AUTH_TOKEN=your_sentry_token  # optional, unused while Sentry is retired
```

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_ENV` | Optional | Environment flag (dev/prod) |
| `KV_REST_API_URL` | Optional | Vercel KV / Upstash Redis URL |
| `KV_REST_API_TOKEN` | Optional | Vercel KV / Upstash Redis token |
| `SENTRY_AUTH_TOKEN` | Optional | Sentry source map uploads (unused: Sentry telemetry retired, integration commented out) |
