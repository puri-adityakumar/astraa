import { cn } from "@/lib/utils";
import { DitherReveal } from "./dither-reveal";

const SIZES = {
  hero: "text-[clamp(2.5rem,12.2vw,5.5rem)] lg:text-[clamp(3.25rem,5.5vw,5rem)]",
  giant: "text-[clamp(2.75rem,9vw,8.25rem)]",
  large: "text-[clamp(2.375rem,5.6vw,5rem)]",
};

interface SteppedHeadingProps {
  lines: readonly [string, string];
  size: keyof typeof SIZES;
  as?: "h1" | "h2";
  id?: string;
  className?: string;
  stepClassName?: string;
  /** Lets falling tiles land on the letters. */
  solid?: boolean;
}

/** Two-line display heading whose second line steps in to the right. */
export function SteppedHeading({
  lines: [first, second],
  size,
  as: Tag = "h2",
  id,
  className,
  stepClassName = "ml-[0.55em] sm:ml-[0.95em]",
  solid = false,
}: SteppedHeadingProps) {
  // The padding keeps descenders inside the box, which the reveal mask clips to.
  const line = "block w-fit pb-[0.14em] -mb-[0.14em]";
  return (
    <Tag
      id={id}
      className={cn(
        "font-semibold tracking-[-0.055em] text-foreground",
        SIZES[size],
        // After the size, or tailwind-merge drops it.
        "leading-[0.95]",
        className,
      )}
    >
      <DitherReveal className={line} data-solid={solid}>{first}{" "}</DitherReveal>
      <DitherReveal className={cn(line, stepClassName)} delay={140} data-solid={solid}>
        {second}
      </DitherReveal>
    </Tag>
  );
}
