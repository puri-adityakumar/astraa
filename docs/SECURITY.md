# Astraa security

## Reporting a vulnerability

Please don't publish vulnerability details in a GitHub issue, pull request or
comment. Email Astraa's maintainer at
[kumar.adityapuri@gmail.com](mailto:kumar.adityapuri@gmail.com) instead.

Describe the affected page or command, what you observed and the potential
impact. Include the site URL or local commit, browser and steps to reproduce
with sample data. Omit credentials, cookies, private files and personal details.

For ordinary bugs, use [GitHub Issues](https://github.com/puri-adityakumar/astraa/issues).
For conduct concerns, see the [Code of Conduct](../CODE_OF_CONDUCT.md#enforcement).

## Security headers

Astraa sends a Content-Security-Policy on every route. The policy keeps executable
code and network connections on explicit origins, allows local `blob:` previews and
the Markdown PDF export iframe, and retains the external APIs and media used by the
application. Markdown documents can reference images from arbitrary HTTPS origins. The
development policy also permits HTTP images so local HTTP fixtures behave like the
production policy after its `upgrade-insecure-requests` rewrite, and its
`connect-src` additionally allows `http://localhost:* ws://localhost:*` for local
APIs and WebSockets; outside those development exemptions, HTTP is not allowed for
scripts, styles, fonts, media, workers, or connections.
The intentionally scheme-scoped `https:` frame source covers the terminal browser
panel (an explicit user-facing arbitrary HTTPS browser surface) as well as the
optional YouTube player in Lofi Focus Studio and the GitHub Sponsors button;
framing arbitrary HTTPS origins is inherent to that wildcard.
Production also permits the narrower `wasm-unsafe-eval` capability required by
Shiki's bundled Oniguruma WebAssembly engine. `unsafe-eval` is enabled only for the
development server because Next.js uses eval-based source maps there; it is absent
from production responses.

Strict-Transport-Security is sent only when `NODE_ENV` is `production`, where the
application is expected to be served over HTTPS. It is intentionally omitted from
development responses so `http://localhost:3000` and local WebSocket connections are
not upgraded to HTTPS. Browsers cache HSTS, so a deployed host must have HTTPS working
before this header is enabled; local development does not opt a developer's browser
into HSTS.
