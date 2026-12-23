"use client";

import { motion } from "framer-motion";

import { useReducedMotion } from "@/lib/animations/hooks";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/animations/variants";
import { ToolWorkspaceHeading } from "@/components/ui/tool-workspace-heading";
import { RegexTesterClient, type RegexPageFrameProps } from "./regex-tester-client";

function RegexPageFrame({ children, onKeyDown }: RegexPageFrameProps) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      onKeyDown={onKeyDown}
      className="mx-auto max-w-5xl pb-4 pt-[4.75rem] lg:pt-20
        [@media(orientation:landscape)_and_(max-height:480px)]:pt-12"
      variants={reduceMotion ? {} : staggerContainer}
      initial="hidden"
      animate="show"
    >
      <motion.div
        variants={reduceMotion ? {} : fadeInUp}
        className="mb-4 [@media(max-height:600px)]:mb-2
          [@media(max-height:600px)]:[&_header>p]:sr-only"
      >
        <ToolWorkspaceHeading title="Regex Tester">
          Test patterns and inspect matches.
        </ToolWorkspaceHeading>
      </motion.div>
      <motion.div variants={reduceMotion ? {} : staggerItem}>{children}</motion.div>
    </motion.div>
  );
}

export function RegexPageClient() {
  return <RegexTesterClient Frame={RegexPageFrame} />;
}
