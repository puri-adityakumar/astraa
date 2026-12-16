"use client";

import Image from "next/image";
import { useState } from "react";

import { contributorAvatarSource } from "@/lib/contributors/avatar-source";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";

interface ContributorAvatarProps {
  name: string;
  imageUrl?: string | null | undefined;
  className?: string;
}

export function ContributorAvatar({ name, imageUrl, className }: ContributorAvatarProps) {
  const source = contributorAvatarSource(imageUrl);

  return (
    <Avatar
      aria-hidden="true"
      className={cn("grid place-items-center bg-accent text-xs font-semibold text-primary", className)}
    >
      {name.slice(0, 2).toUpperCase()}
      {source && <ContributorPhoto key={source} source={source} />}
    </Avatar>
  );
}

function ContributorPhoto({ source }: { source: string }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <Image
      src={source}
      alt=""
      fill
      unoptimized
      referrerPolicy="no-referrer"
      className={cn("bg-accent object-cover", !loaded && "opacity-0")}
      onLoad={() => setLoaded(true)}
      onError={() => setLoaded(false)}
    />
  );
}
