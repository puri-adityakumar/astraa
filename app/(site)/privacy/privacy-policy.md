## Tool content

Tools such as Calculator, JSON Editor, Unit Converter, Image Resizer, Base64, Password Generator,
Hash Generator, Text Generator and Lorem Ipsum process their inputs in your browser. Astraa
does not upload that content as part of those operations. Local processing does not mean that
the page itself makes no network requests or that all work is forgotten when you close the tab.

The Regex Tester can put your pattern, flags, test text and replacement in the part of its URL
after `#`. Anyone you give that URL to can read what it contains, so check it before sharing.

The SQL Formatter works in your browser without connecting to a database or running SQL.
Inline `/sql` commands appear in Terminal history and scrollback until you reload or close
the tab. Use the editor instead if you do not want the SQL echoed in the prompt.

## Online requests

- **Arcade games.** Starting a ranked round requests a random seed and a signed ticket
  valid for one hour. Only choosing **Post score** sends a nickname and moves for
  verification. We don't store moves. PostgreSQL stores each game's top nine qualifying
  nicknames, scores and achievement times until displaced. For accepted scores, a random
  ticket identifier prevents repeat use; expired identifiers are cleared on the next
  accepted submission. Nicknames are public, not accounts. Use a pseudonym.
  The personal best stays in local storage. Leaderboard requests are rate-limited by IP
  when available.
- **Currency Converter.** Your browser requests fiat rates from the Currency API via jsDelivr,
  with ExchangeRate-API as a fallback. Those requests include the base currency code; the browser
  selects the target rate from the response. For crypto, the browser sends the coin and quote
  currency to Astraa, which looks up prices through CoinGecko when configured. The amount you enter
  is used in your browser, not sent in either rate request. Rates can be cached or unavailable.
- **External content.** The Terminal Browser loads the address you enter in an embedded frame.
  Markdown previews can request images from URLs in the document. Currency flags and icons,
  GitHub contributor data and avatars, and the sponsor button also come from outside Astraa.
  Requests to those services can reveal network details such as your IP address to the recipient.
  Following an external link takes you to a site with its own privacy practices.
- **Lofi Focus Studio.** The Night Desk beat and the white, pink and brown noise are generated
  in your browser only after you choose Play or turn a noise on. Lofi Girl is optional: only
  choosing **Load from YouTube** embeds YouTube’s player from `youtube-nocookie.com`, which can
  receive your IP address and has its own privacy practices. Nothing is requested from YouTube
  before that.
- **Dino Jump.** Astraa’s game runs locally. Opening the external-game information does not
  contact that site. Only choosing **Open external site** opens `chromedino.com` in a separate tab,
  without sending the Astraa page as a referrer. The destination can receive your IP address and
  has its own privacy practices. Astraa does not embed the destination.

## Cookies and browser storage

- **Preferences.** `astraa_flavour` remembers Web or Terminal, and `astraa_term_theme` remembers
  the Terminal palette. Both are sent with matching requests to Astraa and last up to one year.
  The Web light or dark theme is stored in your browser separately.
- **Saved on this browser.** Astraa uses IndexedDB, with localStorage as a fallback, for preferences,
  tool settings, usage counts and some tool content. For example, JSON drafts, Regex work,
  Snippet code and saved Markdown files can stay on this browser across reloads.
- **Temporary work.** The Terminal keeps command history and scrollback in memory, not in its
  saved preferences. Reloading or closing the tab clears that history. The JSON editor can
  also use tab-scoped storage to recover a small pending draft on reload.
- **Lofi sessions.** The focus timer, task text and completion, volume, mute, music source and
  noise levels are stored in this browser’s localStorage (`astraa-lofi-studio-v1`) so a session
  can resume. They are not synced to an account. Audio and the YouTube player stay off when you
  return until you start them again.

Clearing Astraa's site data in your browser removes its cookies and saved work on that browser.
Export anything you want to keep first.

## Analytics and visitor counting

- **Vercel Web Analytics and Speed Insights.** Astraa includes both in production builds of Web and
  Terminal. When the deployment serves those scripts, Web Analytics measures visits without
  analytics cookies, and Speed Insights measures page performance, such as load time. Astraa
  does not add tool inputs or results to analytics events.
- **Visitor counter.** When Upstash Redis is configured, the Web home page shows how many
  browsers visited since midnight UTC and how many were visible in the past five minutes.
  A visible Web or Terminal tab checks in about every two minutes on browsers that support
  Web Locks, which coordinate tabs to avoid counting one browser twice. It sends no tool
  input, page address or referrer. A random `astraa_presence` cookie, sent only to the
  check-in endpoint, lets tabs and reloads count once. Redis keeps a hash of this value
  and the latest check-in time, not a browsing history. The identifier changes daily;
  the old cookie and daily records expire by 00:05 UTC to cover the five-minute window.
  Tabs reuse public counts and a refresh time in localStorage for up to two minutes.
  An expired snapshot is discarded on the next check.
- **Home visit total.** A separate `astraa_visited` cookie lasts 24 hours and limits
  repeat increments of the older home-page total. Statistics requests are rate-limited
  using an IP address when available. Astraa uses a temporary hash in server memory for
  these limits, not an IP address in the visitor counts.
- **Sentry is disabled.** Astraa does not initialize Sentry on the client or server, so it
  does not send Sentry error reports, performance traces or session replay.

## Contact

Questions about how Astraa handles data? Email [kumar.adityapuri@gmail.com](mailto:kumar.adityapuri@gmail.com).
