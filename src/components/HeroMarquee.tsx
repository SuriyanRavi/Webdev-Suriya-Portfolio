"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

const MARQUEE_ITEMS = [
  "Antigravity",
  "Claude Code",
  "Codex",
  "Supabase",
  "Vercel",
  "Cloudflare",
  "AI Agents",
  "MCPs",
];

function MarqueeTrack() {
  return (
    <div className="flex shrink-0 items-center gap-8 sm:gap-10 pr-8 sm:pr-10">
      {MARQUEE_ITEMS.map((item) => (
        <React.Fragment key={item}>
          <span className="font-sans text-sm font-medium text-text-secondary whitespace-nowrap">
            {item}
          </span>
          <span
            aria-hidden="true"
            className="text-accent text-xs leading-none select-none"
          >
            ✦
          </span>
        </React.Fragment>
      ))}
    </div>
  );
}

export default function HeroMarquee() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      aria-label="Tools and capabilities"
      className="w-full h-12 sm:h-14 bg-bg-surface/80 border-y border-border-subtle overflow-hidden flex items-center select-none"
    >
      {shouldReduceMotion ? (
        <div className="flex items-center px-4 overflow-x-auto">
          <MarqueeTrack />
        </div>
      ) : (
        <motion.div
          className="flex w-max"
          animate={{ x: ["0%", "-50%"] }}
          transition={{
            duration: 24,
            repeat: Infinity,
            ease: "linear",
          }}
        >
          <MarqueeTrack />
          <MarqueeTrack />
        </motion.div>
      )}
    </section>
  );
}
