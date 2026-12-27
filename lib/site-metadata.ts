import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/page-metadata";
import { socialImage, twitterCard } from "@/lib/social-preview";

/**
 * Shared SEO metadata for the legacy site pages and the terminal flavour.
 */

export const homeMetadata: Metadata = {
  // absolute: the home page sits below the root layout, whose "%s | Astraa"
  // title template would otherwise add a suffix the old home page never had.
  title: { absolute: "Free Online Utility Tools for Developers & Creators" },
  description:
    "Astraa offers free browser tools for calculations, passwords, hashing, Markdown, and images. "
    + "Play arcade games and puzzles in Web. Currency conversion uses online rates.",
  openGraph: {
    siteName: "Astraa",
    images: [socialImage],
    title: "Astraa - Free Online Utility Tools",
    description:
      "Free browser tools, arcade games and puzzles for developers and creators.",
    url: "/",
  },
  twitter: {
    ...twitterCard,
    title: "Astraa - Free Online Utility Tools",
    description: "Free browser tools, arcade games and puzzles. No signup required.",
  },
  alternates: {
    canonical: "/",
  },
};

export const toolsMetadata: Metadata = createPageMetadata({
  path: "/tools",
  title: "Tools",
  description:
    "Explore free browser tools for calculations, passwords, hashing, editing Markdown, and "
    + "resizing images. Currency conversion uses online rates.",
  keywords: ["utility tools", "developer tools", "online tools", "free tools"],
  openGraphDescription: "Free utility tools for developers and creators.",
  twitterDescription: "Free utility tools for developers.",
});

export const base64Metadata: Metadata = createPageMetadata({
  path: "/tools/base64",
  title: "Base64 Encoder & Decoder",
  description:
    "Encode and decode Base64 in your browser using text or files up to 25 MiB. "
    + "Choose URL-safe output without padding or wrap lines at 76 characters.",
  keywords: [
    "base64 encoder",
    "base64 decoder",
    "base64 converter",
    "encode base64",
    "decode base64",
    "url-safe base64",
    "online base64 tool",
    "file to base64",
  ],
  openGraphDescription:
    "Encode and decode Base64 text or files instantly in your browser with URL-safe support.",
});

export const calculatorMetadata: Metadata = createPageMetadata({
  path: "/tools/calculator",
  title: "Scientific Calculator",
  description:
    "Evaluate expressions with logarithms, powers and trigonometry in your browser. "
    + "Choose degrees, radians or gradians for angles.",
  keywords: [
    "scientific calculator",
    "online calculator",
    "math calculator",
    "trigonometry calculator",
    "logarithm calculator",
    "advanced calculator",
    "free calculator",
    "browser calculator",
  ],
  openGraphDescription:
    "Free online scientific calculator with trigonometry, logarithms, and advanced math operations.",
});

export const currencyMetadata: Metadata = createPageMetadata({
  path: "/tools/currency",
  title: "Currency Converter",
  description:
    "Convert between supported currencies using online exchange rates. "
    + "Look up crypto prices in a supported currency when data is available.",
  keywords: [
    "currency converter",
    "exchange rate",
    "forex converter",
    "cryptocurrency converter",
    "online exchange rates",
    "money converter",
    "USD to EUR",
    "currency calculator",
  ],
  openGraphDescription:
    "Convert currencies with online exchange rates and look up crypto prices when available.",
});

export const hashMetadata: Metadata = createPageMetadata({
  path: "/tools/hash",
  title: "Hash Generator",
  description:
    "Calculate an MD5, SHA-1, SHA-256 or SHA-512 checksum for text or a file in your browser. "
    + "Copy the result to compare without uploading the file.",
  keywords: [
    "hash generator",
    "MD5 hash",
    "SHA-256 hash",
    "SHA-512 hash",
    "SHA-1 hash",
    "online hash tool",
    "checksum generator",
    "hash calculator",
  ],
  openGraphDescription:
    "Generate MD5, SHA-1, SHA-256, and SHA-512 hashes instantly in your browser.",
});

export const imageMetadata: Metadata = createPageMetadata({
  path: "/tools/image",
  title: "Image Resizer and Format Converter",
  description:
    "Resize images and convert between JPEG, PNG and WebP without uploading your files. "
    + "Adjust dimensions and see the estimated file size before downloading.",
  keywords: [
    "image resizer",
    "image converter",
    "webp converter",
    "jpeg optimizer",
    "png optimizer",
    "image compression",
    "image tools",
    "resize image online",
  ],
});

export const jsonMetadata: Metadata = createPageMetadata({
  path: "/tools/json",
  title: "JSON Editor",
  description:
    "Format, validate and repair JSON in your browser. Explore the tree, convert JSON to YAML "
    + "or CSV, and generate TypeScript types or Zod schemas.",
  keywords: [
    "json editor",
    "json formatter",
    "json validator",
    "json to yaml",
    "json to csv",
    "json to typescript",
    "json to zod",
    "json schema",
    "developer tools",
  ],
});

export const markdownMetadata: Metadata = createPageMetadata({
  path: "/tools/markdown",
  title: "Markdown Editor with Live Preview",
  description:
    "Write Markdown with live previews of math and diagrams. Save drafts on this device, "
    + "drop in images and export your document as a PDF.",
  keywords: [
    "markdown editor",
    "markdown preview",
    "markdown to pdf",
    "markdown to html",
    "live preview",
    "developer tools",
  ],
  openGraphDescription:
    "Write and preview Markdown in your browser, with math, diagrams, and PDF export.",
});

export const musicMetadata: Metadata = createPageMetadata({
  path: "/tools/music",
  title: "Lofi Focus Studio",
  description:
    "Plan a session with a Pomodoro timer, tasks, a generated lofi beat, Lofi Girl and soft noise.",
  keywords: [
    "pomodoro timer",
    "productivity tool",
    "lofi beats",
    "white noise",
    "task manager",
    "focus studio",
  ],
  robots: {
    index: false,
    follow: true,
  },
});

export const passwordMetadata: Metadata = createPageMetadata({
  path: "/tools/password",
  title: "Password Generator",
  description:
    "Generate a random password, a memorable passphrase or a PIN on your device. "
    + "Choose the length and which characters to include.",
  keywords: [
    "password generator",
    "strong password",
    "random password",
    "secure password",
    "password creator",
    "online password generator",
    "custom password",
    "password tool",
  ],
});

export const regexMetadata: Metadata = createPageMetadata({
  path: "/tools/regex",
  title: "Regex Tester",
  description:
    "Test JavaScript regular expressions in your browser. Inspect matches and capture groups, "
    + "preview replacements and share a pattern with its test text.",
  keywords: [
    "regex tester",
    "regular expression",
    "regex validator",
    "javascript regex",
    "regex playground",
    "regex cheatsheet",
    "online regex tool",
    "regex builder",
  ],
});

export const snippetGeneratorMetadata: Metadata = createPageMetadata({
  path: "/tools/snippet-generator",
  title: "Code Snippet Generator for PNG Images",
  description:
    "Turn code or a screenshot into a PNG in your browser. Choose a theme, font, background "
    + "and aspect ratio, then copy or download the image.",
  keywords: [
    "code snippet generator",
    "code to image",
    "screenshot beautifier",
    "social share code",
    "carbon alternative",
    "ray.so alternative",
  ],
});

export const sqlMetadata: Metadata = createPageMetadata({
  path: "/tools/sql",
  title: "SQL Formatter",
  description:
    "Format one SQL statement or check for basic syntax issues in your browser, without running SQL.",
  keywords: [
    "SQL formatter",
    "SQL beautifier",
    "format SQL",
    "SQL pretty print",
    "SQL query formatter",
    "online SQL formatter",
    "SQL tool",
    "developer tools",
  ],
  robots: { index: false, follow: true },
});

export const textMetadata: Metadata = createPageMetadata({
  path: "/tools/text",
  title: "Lorem Ipsum Generator",
  description:
    "Generate classic lorem ipsum by words, sentences, or paragraphs in your browser.",
  keywords: [
    "lorem ipsum generator",
    "placeholder text",
    "dummy text generator",
    "filler text",
    "lorem generator",
    "sample text",
    "lorem ipsum",
  ],
  openGraphDescription:
    "Generate classic lorem ipsum placeholder text by words, sentences, or paragraphs.",
});

export const unitsMetadata: Metadata = createPageMetadata({
  path: "/tools/units",
  title: "Unit Converter",
  description:
    "Convert length, mass, temperature, time and more in your browser. "
    + "Choose the units, enter a value and swap directions to convert back.",
  keywords: [
    "unit converter",
    "measurement converter",
    "length converter",
    "weight converter",
    "temperature converter",
    "metric converter",
    "imperial converter",
    "conversion tool",
    "unit conversion calculator",
    "measurement tool",
  ],
});

/** Tool metadata keyed by the public /tools/<slug> folder name (14 slugs). */
export const toolMetadataBySlug: Record<string, Metadata> = {
  "base64": base64Metadata,
  "calculator": calculatorMetadata,
  "currency": currencyMetadata,
  "hash": hashMetadata,
  "image": imageMetadata,
  "json": jsonMetadata,
  "markdown": markdownMetadata,
  "music": musicMetadata,
  "password": passwordMetadata,
  "regex": regexMetadata,
  "snippet-generator": snippetGeneratorMetadata,
  "sql": sqlMetadata,
  "text": textMetadata,
  "units": unitsMetadata,
};
