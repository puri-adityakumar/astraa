![Astraa — Browser toolkit. A pixel toolbox with a pencil, ruler and spanner.](docs/assets/readme-banner.png)

<p align="center">
  <a href="https://astraadottech.vercel.app/"><strong>Open Astraa</strong></a> ·
  <a href="#quick-start">Run locally</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

# Astraa (अस्त्र)

Format a JSON response, resize a screenshot or convert miles to kilometres without
leaving your browser. Astraa brings **14 tools and 6 games** into one tab. It's free,
open source and doesn't require an account.

This guide follows `main`. The [live site](https://astraadottech.vercel.app/) may
not include [unreleased changes](CHANGELOG.md#unreleased) yet.

## Web and Terminal

**Terminal** opens by default. Try a calculation or a slash command in Astraa's prompt:

```text
› 2 + 2
  4

› /units 10 km to mi
  10 km = 6.2137 mi
```

Type `/json --open` for the full editor, or `/help` to explore. Press **Tab** to
complete a command or flag and **Enter** to run it.

**Web** gives you a searchable toolkit with graphical controls. Choose
**Menu → Switch to Web** or type `/legacy`. Use **Switch to Terminal** to go back.
Your browser remembers the interface for shared tools. `/web` is an alias for the
Terminal Browser, not the switch.

### What you can do

- **Calculate and convert.** Use the calculator, convert units or look up exchange rates.
- **Work with code.** Inspect JSON as a tree, test a regular expression, format SQL
  without executing it, or encode and decode Base64.
- **Generate text and check files.** Create placeholder text, generate a password or
  PIN, or compute a file hash.
- **Create and focus in Web.** Resize an image, turn a code snippet into a shareable
  image, preview Markdown or start a timer in Lofi Focus Studio.
- **Play in Web.** Open `/arcade` for Snake, Dino Jump, Wayfinder, Memory, Sudoku
  and Word Search. You can play locally without setting up rankings.

<details>
<summary>Terminal command reference</summary>

Use `/help json` for a command's examples. Add `--open` to `/units`, `/currency`,
`/base64`, `/hash`, `/regex`, `/json`, `/text` or `/sql` to open its workspace.

| Try this | Also works | Result |
| --- | --- | --- |
| `/calc --deg sin(90)` | `/calculator` | Calculate in degrees |
| `/units 100 c to f` | `/unit`, `/convert` | Convert temperature |
| `/currency 100 USD to EUR` | `/fx` | Look up a fiat quote online |
| `/base64 hello` | `/b64` | Encode text |
| `/hash hello` | | Compute a SHA-256 digest |
| `/regex /\d+/g a1b22` | `/re` | Find digit sequences |
| `/json {"a":1}` | | Pretty-print JSON |
| `/sql format select id from samples` | | Format a statement |
| `/password --length 24` | `/pw`, `/pass` | Generate a masked password |
| `/text 50 words` | `/lorem` | Generate placeholder text |
| `/browser example.com` | `/web` | Open a site in the browser panel |

Use `/tools` (**Ctrl/Cmd+B**) to browse tools, `/theme list` to see palettes,
`/theme paper` to try one and `/about` for version and project details.
`/clear` (**Ctrl+L**) clears the screen. **Escape** closes an open menu, tray or panel.

</details>

### Where your data goes

Most tools process input in your browser. Some editors save drafts on this device;
Terminal history clears on reload. Keep sensitive text out of the prompt and check
what a shared Regex link contains. Exchange rates, external pages and online rankings
use the network. Read the [privacy notes](app/%28site%29/privacy/privacy-policy.md).

## Quick start

Use **Node.js 24** and npm. No `.env.local`, database or API key is needed to get started.

```bash
git clone https://github.com/puri-adityakumar/astraa.git
cd astraa
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). If that port is busy, run
`npm run dev -- -p 3210` and open [localhost:3210](http://localhost:3210).

Astraa uses Next.js, React and TypeScript. See the [documentation index](docs/README.md)
for the project layout, [optional services](docs/API.md) and development guides.

## Contribute

Found a confusing command, a keyboard trap or a missing example? A short reproduction
or a documentation fix is a good first contribution.

1. [Search issues](https://github.com/puri-adityakumar/astraa/issues) or
   [open one](https://github.com/puri-adityakumar/astraa/issues/new/choose).
2. Describe your approach and wait for assignment before starting work.
3. Follow the [contributing guide](CONTRIBUTING.md) for setup, checks and the target branch.

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).
[Report security concerns privately](docs/SECURITY.md#reporting-a-vulnerability).

## License and credits

Created by [Aditya Kumar Puri](https://github.com/puri-adityakumar) with help from
[Astraa's contributors](https://github.com/puri-adityakumar/astraa/graphs/contributors).
Distributed under the [MIT License](LICENSE).
[Sponsor the project](https://github.com/sponsors/puri-adityakumar).
