/**
 * Page Transition Component
 * Smooth transitions between page navigations
 */

"use client"

import { motion, AnimatePresence } from "framer-motion"
import { usePathname } from "next/navigation"
import { useReducedMotion } from "@/lib/animations/hooks"
import { useState, type ReactNode } from "react"
import { cn } from "@/lib/utils";
import styles from "./page-transition.module.css";

interface PageTransitionProps {
  children: ReactNode
  /**
   * Transition type
   * @default "fade"
   */
  type?: "fade" | "slide" | "scale" | "none"
  className?: string
}

export function PageTransition({ children, type = "fade", className }: PageTransitionProps) {
  const pathname = usePathname()
  const shouldReduce = useReducedMotion()
  const [entryPath, setEntryPath] = useState<string | null>(pathname);
  if (entryPath !== null && entryPath !== pathname) setEntryPath(null);

  if (shouldReduce || type === "none") {
    return <>{children}</>
  }

  const variants = {
    fade: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.3, ease: "easeInOut" }
    },
    slide: {
      initial: { opacity: 0, x: 20 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: -20 },
      transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] }
    },
    scale: {
      initial: { opacity: 0, scale: 0.95 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 1.05 },
      transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] }
    }
  }

  const selectedVariant = variants[type]

  return (
    <AnimatePresence mode="wait" initial={type !== "fade" || pathname === "/"}>
      <motion.div
        key={pathname}
        initial={selectedVariant.initial}
        animate={selectedVariant.animate}
        exit={selectedVariant.exit}
        transition={selectedVariant.transition}
        className={cn(className, type === "fade" && entryPath && entryPath !== "/" && styles.entry)}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
