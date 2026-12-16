"use client"

import { cn } from "@/lib/utils";
import { ContributorAvatar } from "@/components/contributor-avatar";

interface Avatar {
  name: string;
  imageUrl?: string | null | undefined;
  profileUrl: string;
}
interface AvatarCirclesProps {
  className?: string;
  numPeople?: number;
  avatarUrls: Avatar[];
}

export const AvatarCircles = ({
  numPeople = 0,
  className,
  avatarUrls,
}: AvatarCirclesProps) => {
  const linkClassName = "grid size-11 place-items-center rounded-full hover:bg-muted " +
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring";

  return (
    <div className={cn("z-10 flex max-w-full flex-wrap gap-0.5", className)}>
      {avatarUrls.map(({ name, imageUrl, profileUrl }) => (
        <a
          key={profileUrl}
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${name} on GitHub`}
          title={name}
          className={linkClassName}
        >
          <ContributorAvatar name={name} imageUrl={imageUrl} className="border border-border" />
        </a>
      ))}
      {numPeople > 0 && (
        <a
          className={cn(linkClassName, "border border-border text-xs font-medium")}
          href="https://github.com/puri-adityakumar/astraa/graphs/contributors"
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${numPeople} more contributors on GitHub`}
        >
          +{numPeople}
        </a>
      )}
    </div>
  );
};
