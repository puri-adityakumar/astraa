"use client";

import { usePathname } from "next/navigation";

import { footerVariant } from "@/lib/web/footer";
import { Footer } from "@/components/footer";

export function SiteFooter(): React.JSX.Element | null {
  const pathname = usePathname();
  const variant = footerVariant(pathname);
  return variant ? <Footer variant={variant} pathname={pathname} /> : null;
}
