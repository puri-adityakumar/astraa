"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { cn } from "@/lib/utils";

const PixelBlast = dynamic(() => import("@/components/ui/pixel-blast"), {
  ssr: false,
});

let capableGPU: boolean | undefined;

function hasCapableGPU(): boolean {
  if (capableGPU !== undefined) return capableGPU;
  capableGPU = false;
  if (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    capableGPU = gl !== null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    return false;
  }
  return capableGPU;
}

export function LandingBackground() {
  const ruler = useRef<HTMLDivElement>(null);
  const [animate, setAnimate] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !ruler.current) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const observer = new IntersectionObserver(([entry]) => {
      setAnimate(Boolean(entry?.isIntersecting) && hasCapableGPU());
    });
    const update = () => {
      if (desktop.matches && ruler.current) {
        observer.observe(ruler.current);
      } else {
        observer.disconnect();
        setAnimate(false);
      }
    };
    update();
    desktop.addEventListener("change", update);
    return () => {
      observer.disconnect();
      desktop.removeEventListener("change", update);
    };
  }, [reducedMotion]);

  return (
    <div
      className={cn(
        "scenery pointer-events-none absolute inset-y-0 -inset-x-4 overflow-hidden",
        "sm:-inset-x-6 lg:-inset-x-8",
      )}
      aria-hidden="true"
    >
      <Image
        alt=""
        className="pencil absolute"
        src="/assets/foldout/pencil.svg"
        width={320}
        height={460}
        loading="eager"
      />
      <div ref={ruler} className="ruler absolute">
        {animate && !reducedMotion && (
          <div className="absolute inset-0 opacity-15">
            <PixelBlast
              variant="circle"
              color="#7280b8"
              pixelSize={2}
              patternDensity={0.55}
              enableRipples={false}
              edgeFade={0.25}
              speed={0.5}
              transparent
            />
          </div>
        )}
        <Image
          alt=""
          className="relative w-full"
          src="/assets/foldout/ruler.svg"
          width={980}
          height={755}
          loading="eager"
        />
      </div>
    </div>
  );
}
