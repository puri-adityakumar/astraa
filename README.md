![Astraa — A pixel toolbox with a pencil, ruler and spanner.](public/assets/readme-banner.png)

<p align="center">
  <a href="https://astraadottech.vercel.app/"><strong>Open Astraa</strong></a> ·
  <a href="#quick-start">Run locally</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

# Astraa (अस्त्र)

Astraa is a free, open-source browser toolkit with **14 tools and 6 games**.
Check an API response, resize a screenshot for a pull request or start a focus
session without switching sites. Most tools process your input on your device.
No account required.

## Quick start

With **Node.js 24** and **npm** installed:

```bash
git clone https://github.com/puri-adityakumar/astraa.git
cd astraa
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). No API keys needed to get started.

## Features

<p align="center">
  <a href="https://astraadottech.vercel.app/explore">
    <picture>
      <source media="(max-width: 600px)" srcset="public/assets/readme-features-mobile.png">
      <img src="public/assets/readme-features.png" width="100%"
        alt="Explore Astraa. Code: JSON, Regex, SQL, Base64 and Hash.
        Create: Image Resizer, Snippets, Markdown, LaTeX and Lorem Ipsum.
        Everyday: Calculator, Units, Currency, Passwords and Lofi Focus Studio.
        Arcade: Snake, Dino Jump, Wayfinder, Memory, Sudoku and Word Search.">
    </picture>
  </a>
</p>

**Inspect an API response.** Paste JSON into the editor and expand nested fields
in **Tree**. To make a spreadsheet, try `[{"item":"pencil","qty":3}]` and choose
**Convert → CSV**. Each object becomes a row.

**Illustrate a bug report.** Turn a code sample into an image with the Snippet
Generator. For a screenshot, lock the aspect ratio in Image Resizer, change the
width and download a PNG, JPEG or WebP.

**Plan a focus session.** Add a task in Lofi Focus Studio, start a 25-minute
timer and choose a beat or background noise. There's time for a round of Memory
in the five-minute break.

### Using Astraa locally

- **Choose an interface:** Astraa opens in Web by default. On the home page, choose
  **Switch to Terminal** and try `/calc 6 * 7`. Use `/legacy` or **Menu → Switch to Web**
  to return. A cookie remembers your choice on this site for up to a year. Visiting a
  Web-only page like Arcade doesn't change it.
- **Find a tool:** open [Explore](http://localhost:3000/explore) to browse the full collection.
- **Configure optional services:** fiat rates need internet access but no key. See
  [setup instructions](CONTRIBUTING.md#optional-services) for crypto quotes and Arcade
  rankings. Games work without a database in practice mode.
- **Keep your work:** some editors save drafts in your browser. Export your work before
  clearing site data. See [privacy notes](app/%28site%29/privacy/privacy-policy.md).

### Local LaTeX

Open `/tools/latex` in Web. Start with the physics notes, or use **File** to open a UTF-8
`.tex` file, a blank document or a résumé. Type to recompile or press Ctrl/⌘ + Enter.
Download PDF saves the compiled bytes, including the last good preview if marked out of date.
One draft with its local images is saved in this browser; **File → Clear draft** removes it.
Keep the originals: downloading source saves only the `.tex` file.

The editor loads a standalone pdfTeX worker and a 5.5 MiB starter only on this route.
Use `article`, `book` or `letter`, Computer Modern and AMS symbols with `amsmath`, `amssymb`,
`graphicx`, `geometry`, `booktabs`, `xcolor`, `float` and `fancyhdr`. Missing packages are not
fetched. Source is limited to 256 KiB; up to 12 local PNG/JPEG images (5 MiB total, 12 MP each),
15 seconds per compilation and 16 MiB per PDF. No shell, project imports or cloud fallback.
On HTTPS or localhost in production, wait for **Ready offline** before disconnecting.
Offline reload depends on browser storage. See [runtime licenses and sources](public/tools/latex/NOTICE.txt).

[![Contribute](public/assets/readme-contribute.png)](CONTRIBUTING.md)

Found a bug or have an idea for a tool?
[Open an issue](https://github.com/puri-adityakumar/astraa/issues/new/choose)
with a small example and the result you expected. To work on it, share your approach
and wait for assignment. The [contributing guide](CONTRIBUTING.md) covers the project
layout, checks and pull request process.

For questions, reach **Aditya Kumar Puri** on [X](https://x.com/adityawaslost) or
[by email](mailto:kumar.adityapuri@gmail.com).
[Report security concerns privately](.github/SECURITY.md).

<p align="center">
  Made by Aditya Kumar Puri and contributors · <a href="LICENSE">MIT License</a>
</p>

[![Sponsor us on GitHub Sponsors](public/assets/readme-sponsor.png)](https://github.com/sponsors/puri-adityakumar)
