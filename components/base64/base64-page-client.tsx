"use client";

import { motion } from "framer-motion";
import type { PropsWithChildren } from "react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/animations/variants";
import { Base64Client } from "./base64-client";

function Base64PageFrame({ children }: PropsWithChildren) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className="mx-auto max-w-5xl space-y-6 pb-4 pt-[4.75rem] sm:space-y-8 lg:pt-20"
      variants={reduceMotion ? {} : staggerContainer}
      initial="hidden"
      animate="show"
    >
      <motion.header className="space-y-2" variants={reduceMotion ? {} : fadeInUp}>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Base64 Encoder &amp; Decoder
        </h1>
        <p className="text-base text-muted-foreground">Encode or decode text and files.</p>
      </motion.header>
      <motion.div variants={reduceMotion ? {} : staggerItem}>{children}</motion.div>
    </motion.div>
  );
}

export function Base64PageClient() {
  return <Base64Client Frame={Base64PageFrame} />;
}
