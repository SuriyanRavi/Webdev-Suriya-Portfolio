"use client";

import React, { useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useReducedMotion,
  MotionValue,
} from "framer-motion";
import { services, Service } from "@/content/services";

interface DealCardProps {
  service: Service;
  index: number;
  total: number;
  scrollYProgress: MotionValue<number>;
  shouldReduceMotion: boolean | null;
  onSelect: (service: Service) => void;
}

function DealCard({
  service,
  index,
  total,
  scrollYProgress,
  shouldReduceMotion,
  onSelect,
}: DealCardProps) {
  const start = (index / total) * 0.55;
  const end = Math.min(start + 0.35, 1);

  const y = useTransform(scrollYProgress, [start, end], [72, 0]);
  const rotateX = useTransform(scrollYProgress, [start, end], [24, 0]);
  const rotateY = useTransform(
    scrollYProgress,
    [start, end],
    [index % 2 === 0 ? -10 : 10, 0]
  );
  const scale = useTransform(scrollYProgress, [start, end], [0.92, 1]);
  const opacity = useTransform(scrollYProgress, [start, end], [0.25, 1]);

  return (
    <motion.button
      type="button"
      onClick={() => onSelect(service)}
      style={
        shouldReduceMotion
          ? undefined
          : {
              y,
              rotateX,
              rotateY,
              scale,
              opacity,
              transformPerspective: 900,
            }
      }
      whileHover={shouldReduceMotion ? undefined : { y: -4 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={`group relative text-left rounded-2xl bg-bg-surface/90 border border-border-subtle hover:border-accent/60 p-6 sm:p-7 flex flex-col justify-between min-h-[210px] sm:min-h-[230px] shadow-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-accent outline-offset-4 cursor-pointer ${
        index === total - 1 && total % 2 === 1
          ? "sm:col-span-2 sm:w-1/2 sm:mx-auto"
          : ""
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-accent font-semibold px-2.5 py-1 rounded-full bg-accent/10 border border-accent/20">
          {service.tag ?? "Service"}
        </span>
        <span className="font-mono text-xs text-text-tertiary">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>

      <div className="mt-6">
        <h3 className="font-display text-xl sm:text-2xl font-bold text-text-primary group-hover:text-accent transition-colors duration-150">
          {service.title}
        </h3>
        <p className="font-sans text-sm text-text-secondary mt-2 leading-relaxed">
          {service.description}
        </p>
      </div>
    </motion.button>
  );
}

export default function ServicesGrid() {
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: gridRef,
    offset: ["start 85%", "center 55%"],
  });

  const glowOpacity = useTransform(scrollYProgress, [0, 1], [0.15, 0.75]);

  return (
    <section
      id="services"
      className="max-w-[1280px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 py-12 sm:py-16 md:py-24 border-b border-border-subtle overflow-hidden"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="mb-10 sm:mb-14 text-center flex flex-col items-center justify-center"
      >
        <span className="font-mono text-[11px] tracking-[0.04em] uppercase text-accent font-semibold">
          Capabilities
        </span>
        <h2 className="font-display text-2xl sm:text-3xl md:text-5xl font-bold tracking-tight text-text-primary mt-2">
          What I <span className="text-accent">Provide</span>
        </h2>
        <p className="text-text-secondary text-xs sm:text-sm mt-3 max-w-md font-sans">
          Scroll to deal the capabilities, or select any card to explore more.
        </p>
      </motion.div>

      {/* Card Deal Grid with Ambient Electric-Lime Backlight */}
      <div ref={gridRef} className="relative">
        <motion.div
          aria-hidden="true"
          style={{ opacity: shouldReduceMotion ? 0.5 : glowOpacity }}
          className="pointer-events-none absolute -inset-6 rounded-3xl blur-3xl bg-[radial-gradient(circle_at_50%_50%,rgba(194,253,65,0.16),transparent_70%)]"
        />

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 max-w-[900px] mx-auto gap-4 sm:gap-5">
          {services.map((service, index) => (
            <DealCard
              key={service.id}
              service={service}
              index={index}
              total={services.length}
              scrollYProgress={scrollYProgress}
              shouldReduceMotion={shouldReduceMotion}
              onSelect={setSelectedService}
            />
          ))}
        </div>
      </div>

      {/* Details Popup Modal (no icons or emojis) */}
      <AnimatePresence>
        {selectedService && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedService(null)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm cursor-pointer"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="relative z-10 w-full max-w-md rounded-2xl bg-bg-surface border border-border-subtle p-6 sm:p-7 shadow-xl"
            >
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-accent font-semibold">
                  {selectedService.tag ?? "Service"}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedService(null)}
                  className="font-mono text-xs uppercase tracking-wider text-text-secondary hover:text-text-primary px-2.5 py-1 rounded-md border border-border-subtle hover:border-accent/50 transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>

              <h3 className="font-display text-2xl font-bold text-text-primary mt-4">
                {selectedService.title}
              </h3>
              <p className="font-sans text-sm text-text-secondary mt-3 leading-relaxed">
                {selectedService.details}
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
