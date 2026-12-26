import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/page-metadata";
import { socialImage, twitterCard } from "@/lib/social-preview";

/**
 * Shared SEO metadata for the legacy site pages and the terminal flavour.
 * Values are copied verbatim from the original app/(site) pages so <title>,
 * description and canonical stay identical across both flavours.
 */

export const homeMetadata: Metadata = {
  // absolute: the home page sits below the root layout, whose "%s | Astraa"
  // title template would otherwise add a suffix the old home page never had.
  title: { absolute: "Free Online Utility Tools for Developers & Creators" },
  description:
    "Astraa offers free browser tools for calculations, passwords, hashing, Markdown, and images. "
    + "Play arcade games and puzzles in Web. Currency conversion uses online rates.",
  openGraph: {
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
    "Encode text or files to Base64 and decode Base64 back. URL-safe variant support, drag-and-drop, image preview — all in your browser.",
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
    "Perform complex math calculations with our free Google-style scientific calculator. Supports trigonometry, logarithms, and advanced operations in your browser.",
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

export const epochMetadata: Metadata = createPageMetadata({
  path: "/tools/epoch",
  title: "Unix Time Converter",
  description:
    "Convert Unix seconds, milliseconds and ISO 8601 dates in your browser. "
    + "Check UTC and local time, then copy the result with millisecond precision.",
  keywords: ["Unix timestamp", "epoch converter", "ISO 8601", "UTC", "milliseconds"],
});

export const hashMetadata: Metadata = createPageMetadata({
  path: "/tools/hash",
  title: "Hash Generator",
  description:
    "Generate secure hash outputs including MD5, SHA-1, SHA-256, and SHA-512. Free online hashing tool for developers with instant client-side processing.",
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
  title: "Image Resizer",
  description:
    "Upload and resize your images with multiple format options. Support for JPEG, PNG, and WebP formats with quality control. Free browser-based image tool.",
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
  openGraphDescription:
    "Resize and convert images to JPEG, PNG, or WebP with quality control. Free and private.",
});

export const jsonMetadata: Metadata = createPageMetadata({
  path: "/tools/json",
  title: "JSON Editor",
  description:
    "Edit, format, validate, repair and convert JSON in your browser. Tree view, YAML/CSV/Markdown converters, TypeScript and Zod generators. Handles up to 50 MB. 100% local.",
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
  openGraphDescription: "Edit, format, convert and generate types from JSON. 100% local, up to 50 MB.",
});

export const markdownMetadata: Metadata = createPageMetadata({
  path: "/tools/markdown",
  title: "Markdown Editor",
  description:
    "Write Markdown with live preview. Local-only file storage, math and diagram rendering, drag-drop images, and PDF export. Free browser-based tool.",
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
  twitterDescription: "Write Markdown with live preview. Free, local, browser-based.",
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
    "Create strong, secure passwords with customizable length and character options. Generate random passwords with uppercase, lowercase, numbers, and symbols instantly.",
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
  openGraphDescription:
    "Generate strong, secure passwords with customizable options. Free and private.",
});

export const regexMetadata: Metadata = createPageMetadata({
  path: "/tools/regex",
  title: "Regex Tester",
  description:
    "Test and validate JavaScript regular expressions live in your browser. Capture-group highlights, replace mode, starter library, click-to-insert cheatsheet, and shareable URLs.",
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
  openGraphDescription:
    "Live JavaScript regex playground with capture-group highlights, replace mode, and shareable URLs.",
});

export const snippetGeneratorMetadata: Metadata = createPageMetadata({
  path: "/tools/snippet-generator",
  title: "Code Snippet Generator",
  description:
    "Create beautiful, social-ready images from code snippets or screenshots. " +
    "Choose gradients, themes, fonts, and aspect ratios. " +
    "All processing happens locally in your browser.",
  keywords: [
    "code snippet generator",
    "code to image",
    "screenshot beautifier",
    "social share code",
    "carbon alternative",
    "ray.so alternative",
  ],
  openGraphDescription: "Generate shareable code and screenshot images with gradient backgrounds.",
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
    "Convert between different units of measurement including length, weight, temperature, and more. Free online unit conversion tool with metric and imperial support.",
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
  openGraphDescription:
    "Convert length, weight, temperature, and more. Free online unit conversion tool.",
});

/** Tool metadata keyed by the public /tools/<slug> folder name. */
export const toolMetadataBySlug: Record<string, Metadata> = {
  "base64": base64Metadata,
  "calculator": calculatorMetadata,
  "currency": currencyMetadata,
  "epoch": epochMetadata,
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
