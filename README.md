![Astraa — A pixel toolbox with a pencil, ruler and spanner.](public/assets/readme-banner.png)

<p align="center">
  <a href="https://astraadottech.vercel.app/"><strong>Open Astraa</strong></a> ·
  <a href="#quick-start">Run locally</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

# Astraa (अस्त्र)

Astraa is a free, open-source collection of browser tools and six arcade games.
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
        Create: Image Resizer, Snippets, Markdown and Lorem Ipsum.
        Everyday: Calculator, Units, Currency, Passwords and Lofi Focus Studio.
        Arcade: Snake, Dino Jump, Wayfinder, Memory, Sudoku and Word Search.">
    </picture>
  </a>
</p>

**Inspect an API response.** Paste JSON into the editor and expand nested fields
in **Tree**. To make a spreadsheet, try `[{"item":"pencil","qty":3}]` and choose
**Convert → CSV**. Each object becomes a row.

**Read a timestamp.** Open [Unix time](http://localhost:3000/tools/epoch) locally or try
`/epoch 1700000000123 --ms` in Terminal. Both show `2023-11-14T22:13:20.123Z` in UTC.
Use `--s` for seconds. ISO dates need `Z` or an offset such as `+05:30`.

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
