<p align="center">
  <img src=".github/assets/astraa.jpg" alt="astraa" />
</p>
<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?style=for-the-badge" alt="Next.js" />
  <img src="https://img.shields.io/badge/TypeScript-5-blue?style=for-the-badge" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Radix_UI-Primitives-success?style=for-the-badge" alt="Radix UI" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License" />
</p>

<h2 align="center">
  Astraa (अस्त्र) browser-based utility toolkit that brings together a collection of powerful tools and games in one place.
</h2 >



<p align="center">
  <a href="https://astraa.notion.site/roadmap">
    <img src="https://img.shields.io/badge/Roadmap-Notion-000000?logo=notion&style=for-the-badge" alt="Roadmap" />
  </a>
  <a href="https://astraa.notion.site/roadmap">
    <img src="https://img.shields.io/badge/Docs-Notion-000000?logo=notion&style=for-the-badge" alt="Docs" />
  </a>
  <a href="https://astraa.notion.site/">
    <img src="https://img.shields.io/badge/Blog-Notion-000000?logo=notion&style=for-the-badge" alt="Blog" />
  </a>
  <a href="https://x.com/adityawaslost">
    <img src="https://img.shields.io/badge/Follow-000000?logo=x&style=for-the-badge" alt="Community" />
  </a>
</p>

## Quick Start

### Prerequisites
- **Node.js**: 20.20.2 for the verified local build
- **Package manager**: npm, using the checked-in lockfile

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/puri-adityakumar/astraa.git
   cd astraa
   ```

2. **Install dependencies**
   ```bash
   npm ci --ignore-scripts --no-audit --no-fund
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) to view the app.

## Terminal and Web

The home page and supported tool pages open in **Terminal** by default. Type an expression or a slash
command at the prompt. Quick results stay in the transcript; editors and other workspaces
open when requested. **Web** offers graphical controls for the same tools. Most tool inputs
stay in your browser, but features such as online rates and the Terminal Browser use the network.

### Slash commands

| Command | Aliases | Example | What happens |
|---------|---------|---------|--------------|
| `/calculator` | `/calc` | `2 + 2` · `/calc --deg sin(90)` | Inline math; no Terminal keypad |
| `/units` | `/unit`, `/convert` | `/units 10 km to mi` | Inline answer `10 km = 6.2137 mi` |
| `/base64` | `/b64` | `/base64 hello` · `/base64 decode aGVsbG8=` | Encodes/decodes Base64 inline |
| `/hash` | — | `/hash hello` · `/hash md5 hello` | Inline digest (sha256 by default) |
| `/regex` | `/re` | `/regex /\d+/g a1b22c333` | Match count and matches inline |
| `/json` | — | `/json {"a":1}` | Validates and pretty-prints JSON inline |
| `/password` | `/pw`, `/pass` | `/password --length 24` · `/pw --pin 6` | Generates a masked result, with explicit reveal and copy |
| `/currency` | `/fx` | `/currency 100 USD to EUR` | Inline online fiat quote; use `/currency --open` for comparisons or crypto |
| `/text` | `/lorem` | `/text 50 words` · `/text 3 paragraphs` | Generates lorem ipsum placeholder text locally |
| `/sql` | — | `/sql format select id from samples` · `/sql --open` | Formats or checks a supported statement without executing it |
| `/browser` | `/web` | `/browser` · `/browser example.com` | Opens a web page in the side browser panel; bare hosts get `https://` |
| `/help` | — | `/help` · `/help calculator` | Lists every command with usage |
| `/about` | `about` | `/about` | Shows the version, creator, license and GitHub repository |
| `/tools` | — | `/tools` | Opens the Tools tray (also `Ctrl/Cmd+B`) |
| `/clear` | — | `/clear` | Clears the screen (also `Ctrl+L`) |
| `/theme` | — | `/theme dracula` | Lists or switches the colour scheme |
| `/legacy` | — | `/legacy` | Switches to Web |

Bare quick commands and invalid input give inline guidance without replacing an active editor.
Use `--open` for the Units, Base64, Hash, Regex, JSON, Currency, Lorem and SQL workspaces.
Use `/help <command>` for examples. Tab completes a command or flag; Enter runs it.

### Web-only features

Arcade, Image Resizer, Code Snippet Generator, Markdown Viewer and Music (Lofi Focus Studio)
are available in Web. Their direct links work without changing your saved interface.
Use `/legacy` to switch to Web, or open `/arcade` for Snake, Dino Jump, Memory, Sudoku,
Word Search and Wayfinder. Old `/games` links redirect to the corresponding Arcade pages.
See [the API guide](docs/API.md) for optional PostgreSQL rankings and replay verification.

### Responsive layout

Menu opens Tools, Help and shortcuts, themes and the Web switch. Look at the top right on
desktop or below the prompt on phones. When space is short, Menu moves up to the header.
Press `Escape` to dismiss an open menu, tray or panel.

### Colour schemes

Use `/theme list` to see the Terminal palettes, including Firecrawl, Supabase, Vercel,
Foldout, Cobalt and Paper. Switch with `/theme <name>`, or run `/theme` to open the Theme tray.
Panels inherit the active palette.

### Fonts

Three Geist families, all served locally: **Geist Pixel** for the ASTRAA logo and banner,
**Geist Sans** for interface text, and **Geist Mono** for the prompt, commands and output.

### Cookies and privacy

The terminal persists only two cookies, both set client-side for one year:
`astraa_flavour` remembers which interface you chose, and `astraa_term_theme` remembers your
colour scheme. Command history and scrollback stay in memory until you reload or close the tab.
Individual tools can save work in the browser. For example, Lofi keeps the timer, tasks,
volume and mute locally and does not start audio when you return. See `/privacy` for details.

### Switching interfaces

Use **Switch to Web** or type `/legacy` in Terminal; use **Switch to Terminal** to go back.
The same tool URL follows the preference stored in `astraa_flavour`.

## Development

```bash
npm run dev        # Start development server
npm run build      # Production build
npm start          # Start production server
npm run lint       # Run ESLint
npm test           # Run unit tests (Vitest)
npm run test:watch # Run tests in watch mode
```

The dev server listens on [http://localhost:3000](http://localhost:3000) by default; pass a
different port with `npm run dev -- -p 3210` if port 3000 is taken.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

<p align="center">
  <i>"If you find astraa useful, consider sponsoring the project ❤️"</i>
</p>
