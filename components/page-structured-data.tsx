import type { Metadata } from "next";

import { SITE_URL } from "@/lib/page-metadata";
import { GITHUB_REPO_URL } from "@/lib/web/github";

const PUBLISHER = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: "Astraa",
  url: SITE_URL,
  logo: `${SITE_URL}/assets/astraa_icon_512.png`,
  sameAs: [GITHUB_REPO_URL],
};

export function PageStructuredData({ metadata }: { metadata: Metadata }): React.JSX.Element | null {
  const path = metadata.alternates?.canonical;
  if (typeof path !== "string") return null;

  let page;
  if (path === "/") {
    page = { "@type": "WebSite", name: "Astraa", publisher: PUBLISHER };
  } else if (path === "/tools") {
    page = { "@type": "CollectionPage", name: metadata.title };
  } else if (path.startsWith("/tools/")) {
    page = {
      "@type": "WebApplication",
      name: metadata.title,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
      publisher: { "@id": PUBLISHER["@id"], name: PUBLISHER.name },
    };
  } else {
    return null;
  }

  const data = {
    "@context": "https://schema.org",
    ...page,
    url: new URL(path, SITE_URL).href,
    description: metadata.description,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
