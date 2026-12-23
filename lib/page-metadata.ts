import type { Metadata } from "next";
import { socialImage, twitterCard } from "@/lib/social-preview";

interface PageMetadataOptions extends Pick<Metadata, "keywords" | "robots"> {
  path: `/${string}`;
  title: string | { absolute: string };
  description: string;
  openGraphDescription?: string;
  twitterDescription?: string | false;
}

export function createPageMetadata({
  path,
  title,
  description,
  openGraphDescription = description,
  twitterDescription = openGraphDescription,
  ...fields
}: PageMetadataOptions): Metadata {
  const socialTitle = typeof title === "string" ? title : title.absolute;

  return {
    title,
    description,
    ...fields,
    openGraph: {
      images: [socialImage],
      title: socialTitle,
      description: openGraphDescription,
      url: path,
    },
    ...(twitterDescription === false
      ? {}
      : { twitter: { ...twitterCard, title: socialTitle, description: twitterDescription } }),
    alternates: { canonical: path },
  };
}
