"use client";

import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { PointerEvent as ReactPointerEvent, SVGProps } from "react";
import {
  animate,
  domAnimation,
  LazyMotion,
  m,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import type { MotionStyle, Transition } from "framer-motion";

const cn = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(" ");

export interface EliasSocialLink {
  label: string;
  href: string;
  icon?: React.ReactNode;
}

export interface EliasMotion {
  delays: {
    first: number;
    last: number;
    portrait: number;
    intro: number;
    socials: number;
  };
  letterStagger: number;
  depth: { portrait: number; first: number; last: number };
  spotlight: { radius: number; readyAfter: number };
  cursor: { dot: number; ring: number };
}

export interface EliasSplash {
  drawAt: number;
  drawDuration: number;
  floodAt: number;
  floodDuration: number;
  openAt: number;
  openDuration: number;
  fontTimeout: number;
}

type Overrides<T> = {
  [K in keyof T]?: T[K] extends object ? Partial<T[K]> : T[K];
};

export interface EliasProps {
  name?: { first: string; last: string };
  intro?: { roles: string[]; headline: string[]; description: string };
  portrait?: { src: string; alt: string; width: number; height: number };
  socialLinks?: EliasSocialLink[];
  motion?: Overrides<EliasMotion>;
  splash?: Partial<EliasSplash>;
  reducedMotion?: boolean;
  className?: string;
}

const EASE = [0.16, 1, 0.3, 1] as const;

const DEFAULT_MOTION: EliasMotion = {
  delays: {
    first: 0.1,
    last: 0.25,
    portrait: 0.4,
    intro: 0.8,
    socials: 1.15,
  },
  letterStagger: 0.055,
  depth: { portrait: 14, first: 6, last: 9 },
  spotlight: { radius: 145, readyAfter: 2.1 },
  cursor: { dot: 10, ring: 44 },
};

const DEFAULT_SPLASH: EliasSplash = {
  drawAt: 0.1,
  drawDuration: 0.75,
  floodAt: 0.7,
  floodDuration: 0.65,
  openAt: 1.4,
  openDuration: 0.85,
  fontTimeout: 1.2,
};

const MEDIA = {
  finePointer: "(hover: hover) and (pointer: fine)",
  composition: "(min-width: 1024px) and (min-aspect-ratio: 5/4)",
  reducedMotion: "(prefers-reduced-motion: reduce)",
};

interface EliasContextValue {
  NAME: { first: string; last: string };
  INTRO: { roles: string[]; headline: string[]; description: string };
  IMAGES: {
    portrait:
    | { src: string; alt: string; width: number; height: number }
    | undefined;
  };
  SOCIAL_LINKS: EliasSocialLink[];
  MOTION: EliasMotion;
  SPLASH: EliasSplash;
  REDUCED: boolean | undefined;
}

const EliasContext = createContext<EliasContextValue | null>(null);

const useElias = () => {
  const value = useContext(EliasContext);
  if (!value) throw new Error("Elias parts must render inside <EliasHero>");
  return value;
};

const useReduce = () => {
  const { REDUCED } = useElias();
  const system = useReducedMotion();
  return REDUCED ?? system;
};

const IntroContext = createContext(true);
const useIntroStarted = () => useContext(IntroContext);

const useMediaQuery = (query: string) => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query]
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
};

const reveal = (
  reduceMotion: boolean | null,
  delay: number,
  duration = 1
): Transition => {
  return reduceMotion ? { duration: 0 } : { delay, duration, ease: EASE };
};

const AuthorInkFilters = (props: SVGProps<SVGSVGElement>) => {
  return (
    <svg
      width="0"
      height="0"
      aria-hidden
      focusable="false"
      className="absolute"
      {...props}
    >
      {/* Maps portrait brightness from #0A0A0C -> #1B1B1F -> rgb(194,253,65) -> #FFFFFF */}
      <filter id="ea-ink-duotone" colorInterpolationFilters="sRGB">
        <feColorMatrix
          type="matrix"
          values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0"
        />
        <feComponentTransfer>
          <feFuncR type="table" tableValues="0.039 0.106 0.761 1" />
          <feFuncG type="table" tableValues="0.039 0.106 0.992 1" />
          <feFuncB type="table" tableValues="0.047 0.122 0.255 1" />
        </feComponentTransfer>
      </filter>

      <filter id="ea-ink-outline">
        <feMorphology
          in="SourceAlpha"
          operator="erode"
          radius="2"
          result="inside"
        />
        <feComposite in="SourceGraphic" in2="inside" operator="out" />
      </filter>
    </svg>
  );
};

type MaskedWordProps = {
  text: string;
  delay: number;
  from: "below" | "above";
  reverse?: boolean;
};

const measureKerning = (element: HTMLElement, text: string) => {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return [];

  const style = getComputedStyle(element);
  const shown =
    style.textTransform === "uppercase" ? text.toUpperCase() : text;
  context.font = `${style.fontWeight} 100px ${style.fontFamily}`;

  const width = (value: string) => context.measureText(value).width;

  return [...shown].map((letter, index) => {
    const next = shown[index + 1];
    return next ? (width(letter + next) - width(letter) - width(next)) / 100 : 0;
  });
};

const MaskedWord = ({
  text,
  delay,
  from,
  reverse = false,
}: MaskedWordProps) => {
  const { MOTION } = useElias();
  const [kerning, setKerning] = useState<number[]>([]);
  const wordRef = useRef<HTMLSpanElement>(null);
  const reduceMotion = useReduce();
  const started = useIntroStarted();

  const letters = [...text];
  const offset = from === "below" ? "105%" : "-105%";

  useEffect(() => {
    let active = true;
    document.fonts.ready.then(() => {
      if (active && wordRef.current) {
        setKerning(measureKerning(wordRef.current, text));
      }
    });
    return () => {
      active = false;
    };
  }, [text]);

  return (
    <span ref={wordRef} aria-hidden className="inline-block whitespace-nowrap">
      {letters.map((letter, index) => {
        const order = reverse ? letters.length - 1 - index : index;
        return (
          <span
            key={`${letter}-${index}`}
            className="ea-letter-mask inline-block"
            style={
              kerning[index]
                ? { marginRight: `${kerning[index]}em` }
                : undefined
            }
          >
            <m.span
              className="inline-block"
              initial={{ transform: `translateY(${offset})` }}
              animate={started ? { transform: "translateY(0%)" } : undefined}
              transition={reveal(
                reduceMotion,
                delay + order * MOTION.letterStagger,
                1.05
              )}
            >
              {letter}
            </m.span>
          </span>
        );
      })}
    </span>
  );
};

type CursorMode = "dot" | "link";
const TRAIL_SPRING = { stiffness: 420, damping: 34, mass: 0.5 };

const modeFor = (target: EventTarget | null): CursorMode => {
  if (!(target instanceof Element)) return "dot";
  if (target.closest("a, button")) return "link";
  return "dot";
};

const InkCursor = () => {
  const [mode, setMode] = useState<CursorMode>("dot");
  const rootRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<CursorMode>("dot");

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const visible = useMotionValue(0);
  const trailX = useSpring(x, TRAIL_SPRING);
  const trailY = useSpring(y, TRAIL_SPRING);

  const { MOTION } = useElias();
  const { dot, ring } = MOTION.cursor;

  useEffect(() => {
    const hero = rootRef.current?.parentElement;
    if (!hero) return;

    const handleMove = (event: PointerEvent) => {
      const rect = hero.getBoundingClientRect();
      const next = modeFor(event.target);

      x.set(event.clientX - rect.left);
      y.set(event.clientY - rect.top);
      visible.set(1);

      if (next !== modeRef.current) {
        modeRef.current = next;
        setMode(next);
      }
    };

    const handleLeave = () => visible.set(0);

    hero.addEventListener("pointermove", handleMove, { passive: true });
    hero.addEventListener("pointerleave", handleLeave);

    return () => {
      hero.removeEventListener("pointermove", handleMove);
      hero.removeEventListener("pointerleave", handleLeave);
    };
  }, [x, y, visible]);

  return (
    <div
      ref={rootRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-[60] overflow-hidden"
    >
      <m.div
        className="absolute top-0 left-0"
        style={{ x: trailX, y: trailY, opacity: visible }}
      >
        <m.div
          className="border-ea-accent absolute rounded-full border-[1.5px]"
          style={{ width: ring, height: ring, left: -ring / 2, top: -ring / 2 }}
          initial={{ transform: "scale(0.2)", opacity: 0 }}
          animate={
            mode === "link"
              ? { transform: "scale(1)", opacity: 1 }
              : { transform: "scale(0.2)", opacity: 0 }
          }
          transition={{ duration: 0.35, ease: EASE }}
        />
      </m.div>

      <m.div
        className="absolute top-0 left-0"
        style={{ x, y, opacity: visible }}
      >
        <m.div
          className="bg-ea-accent ring-ea-page absolute rounded-full ring-2"
          style={{ width: dot, height: dot, left: -dot / 2, top: -dot / 2 }}
          animate={{
            transform: mode === "dot" ? "scale(1)" : "scale(0.5)",
          }}
          transition={{ duration: 0.3, ease: EASE }}
        />
      </m.div>
    </div>
  );
};

const SWEEP_EASE = [0.76, 0, 0.24, 1] as const;
const FLOOD = { fromRadius: 70, toRadius: 760 };

type InkSplashProps = { onOpen: () => void };

const InkSplash = ({ onOpen }: InkSplashProps) => {
  const { INTRO, NAME, SPLASH } = useElias();
  const [tracing, setTracing] = useState(false);
  const [done, setDone] = useState(false);
  const openedRef = useRef(false);

  const clipId = useId();
  const hole = useMotionValue(0);
  const holeEdge = useTransform(hole, (value) => value - 1);
  const maskImage = useMotionTemplate`radial-gradient(circle ${hole}px at 50% 50%, transparent ${holeEdge}px, #000 ${hole}px)`;
  const wipeId = useId();

  const open = useCallback(() => {
    if (openedRef.current) return;
    openedRef.current = true;
    onOpen();

    const radius = Math.hypot(window.innerWidth, window.innerHeight) / 2 + 24;
    animate(hole, radius, {
      duration: SPLASH.openDuration,
      ease: SWEEP_EASE,
    }).then(() => setDone(true));
  }, [hole, onOpen, SPLASH.openDuration]);

  useEffect(() => {
    let active = true;
    const timeout = new Promise((resolve) =>
      window.setTimeout(resolve, SPLASH.fontTimeout * 1000)
    );

    Promise.race([document.fonts.ready, timeout]).then(() => {
      if (active) setTracing(true);
    });

    return () => {
      active = false;
    };
  }, [SPLASH.fontTimeout]);

  useEffect(() => {
    if (!tracing) return;
    const timer = window.setTimeout(open, SPLASH.openAt * 1000);
    return () => window.clearTimeout(timer);
  }, [tracing, open, SPLASH.openAt]);

  useEffect(() => {
    if (done) return;
    const root = document.documentElement;
    const previous = root.style.overflow;

    root.style.overflow = "hidden";
    window.addEventListener("keydown", open);

    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", open);
    };
  }, [done, open]);

  if (done) return null;

  return (
    <m.div
      aria-hidden
      className="ea-splash bg-ea-ink fixed top-0 left-0 z-50 flex h-svh w-full flex-col"
      style={{ maskImage, WebkitMaskImage: maskImage }}
      onPointerDown={open}
    >
      <div className="ea-wrap flex h-19 shrink-0 items-center">
        <m.p
          className="text-ea-page/70 flex gap-[0.6em] text-[11px] font-medium tracking-[0.2em] uppercase"
          initial={{ opacity: 0 }}
          animate={tracing ? { opacity: 1 } : undefined}
          transition={{ delay: 0.2, duration: 0.8 }}
        >
          {INTRO.roles.map((role, index) => (
            <Fragment key={role}>
              {index > 0 && <span className="text-ea-accent">/</span>}
              <span>{role}</span>
            </Fragment>
          ))}
        </m.p>
      </div>

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <svg
          viewBox="0 23 1000 414"
          className="ea-splash-name font-ea-display font-black"
        >
          <defs>
            <clipPath id={wipeId}>
              <m.rect
                x={0}
                y={0}
                width={1000}
                height={440}
                style={{ originX: 0 }}
                initial={{ scaleX: 0 }}
                animate={tracing ? { scaleX: 1 } : undefined}
                transition={{
                  delay: SPLASH.drawAt,
                  duration: SPLASH.drawDuration,
                  ease: EASE,
                }}
              />
            </clipPath>
            <clipPath id={clipId}>
              <m.circle
                cx={0}
                cy={230}
                r={FLOOD.fromRadius}
                initial={{ x: -260, scale: 1 }}
                animate={
                  tracing
                    ? { x: 500, scale: FLOOD.toRadius / FLOOD.fromRadius }
                    : undefined
                }
                transition={{
                  delay: SPLASH.floodAt,
                  duration: SPLASH.floodDuration,
                  ease: SWEEP_EASE,
                }}
              />
            </clipPath>
          </defs>

          <g
            clipPath={`url(#${wipeId})`}
            filter="url(#ea-ink-outline)"
            textAnchor="middle"
          >
            <text
              x={500}
              y={255}
              fontSize={300}
              letterSpacing="0.02em"
              fill="var(--color-ea-accent)"
            >
              {NAME.first.toUpperCase()}
            </text>
            <text
              x={500}
              y={424}
              fontSize={196}
              letterSpacing="0.02em"
              fill="var(--color-ea-page)"
            >
              {NAME.last.toUpperCase()}
            </text>
          </g>

          <g clipPath={`url(#${clipId})`} textAnchor="middle">
            <text
              x={500}
              y={255}
              fontSize={300}
              letterSpacing="0.02em"
              fill="var(--color-ea-accent)"
            >
              {NAME.first.toUpperCase()}
            </text>
            <text
              x={500}
              y={424}
              fontSize={196}
              letterSpacing="0.02em"
              fill="var(--color-ea-page)"
            >
              {NAME.last.toUpperCase()}
            </text>
          </g>
        </svg>
      </div>
    </m.div>
  );
};

const WRITTEN = {
  hidden: {
    opacity: 0,
    transform: "translateY(0.45em)",
    clipPath: "inset(0% 0% 100% 0%)",
  },
  shown: {
    opacity: 1,
    transform: "translateY(0em)",
    clipPath: "inset(-20% -5% -35% -5%)",
  },
};

const AuthorIntro = () => {
  const { INTRO, MOTION } = useElias();
  const reduceMotion = useReduce();
  const started = useIntroStarted();
  const start = MOTION.delays.intro;

  return (
    <div className="ea-intro">
      <m.p
        className="ea-intro-roles text-ea-ink font-bold uppercase"
        initial={WRITTEN.hidden}
        animate={started ? WRITTEN.shown : undefined}
        transition={reveal(reduceMotion, start, 0.9)}
      >
        {INTRO.roles.map((role, index) => (
          <Fragment key={role}>
            {index > 0 && (
              <span aria-hidden className="text-ea-accent">
                /
              </span>
            )}
            <span>{role}</span>
          </Fragment>
        ))}
      </m.p>

      {INTRO.headline.length > 0 && (
        <p className="ea-intro-headline text-ea-ink font-medium">
          {INTRO.headline.map((line, index) => (
            <m.span
              key={line}
              className="block"
              initial={WRITTEN.hidden}
              animate={started ? WRITTEN.shown : undefined}
              transition={reveal(reduceMotion, start + 0.1 + index * 0.09, 1)}
            >
              {line}
            </m.span>
          ))}
        </p>
      )}

      <m.hr
        className="ea-intro-rule bg-ea-accent origin-left border-0"
        initial={{ transform: "scaleX(0)" }}
        animate={started ? { transform: "scaleX(1)" } : undefined}
        transition={reveal(reduceMotion, start + 0.45, 0.9)}
      />

      <m.p
        className="ea-intro-description text-ea-muted font-light"
        initial={{ opacity: 0, transform: "translateY(10px)" }}
        animate={
          started ? { opacity: 1, transform: "translateY(0px)" } : undefined
        }
        transition={reveal(reduceMotion, start + 0.55, 0.9)}
      >
        {INTRO.description}
      </m.p>
      <m.div
        className="ea-actions"
        initial={{ opacity: 0 }}
        animate={started ? { opacity: 1 } : undefined}
        transition={reveal(reduceMotion, start + 0.65, 0.7)}
      >
        <a href="#work" className="ea-primary">
          View My Work <span aria-hidden>→</span>
        </a>
        <a href="#contact">Work With Me</a>
      </m.div>
      <SocialLinks />
    </div>
  );
};

const SocialLinks = () => {
  const { MOTION, SOCIAL_LINKS } = useElias();
  const reduceMotion = useReduce();
  const started = useIntroStarted();

  const enter = (step: number) =>
    reveal(reduceMotion, MOTION.delays.socials + step * 0.07, 0.8);

  return (
    <ul
      aria-label="Social links"
      className="ea-socials text-ea-ink flex items-center gap-2.5 text-[14px] lg:gap-2 lg:text-[13px]"
    >
      {SOCIAL_LINKS.map((link, index) => (
        <Fragment key={link.label}>
          {index > 0 && (
            <m.li
              aria-hidden
              className="text-ea-accent"
              initial={{ opacity: 0 }}
              animate={started ? { opacity: 1 } : undefined}
              transition={enter(index * 2 - 1)}
            >
              /
            </m.li>
          )}
          <m.li
            initial={{ opacity: 0, transform: "translateY(8px)" }}
            animate={
              started ? { opacity: 1, transform: "translateY(0px)" } : undefined
            }
            transition={enter(index * 2)}
          >
            <a
              href={link.href}
              target={link.href.startsWith("mailto:") ? undefined : "_blank"}
              rel={link.href.startsWith("mailto:") ? undefined : "noreferrer"}
              aria-label={link.label}
              title={link.label}
              className="ea-link inline-flex min-h-10 items-center gap-1.5"
            >
              {link.icon ?? link.label}
            </a>
          </m.li>
        </Fragment>
      ))}
    </ul>
  );
};

const DEPTH_SPRING = { stiffness: 50, damping: 18, mass: 0.9 };
const SPOT_SPRING = { stiffness: 380, damping: 36, mass: 0.6 };

const HeroSection = () => {
  const { IMAGES, MOTION, NAME, REDUCED } = useElias();
  const [opened, setOpened] = useState(false);
  const [spotReady, setSpotReady] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const spotOpenRef = useRef(false);

  const reduceMotion = useReduce();
  const finePointer = useMediaQuery(MEDIA.finePointer);
  const composition = useMediaQuery(MEDIA.composition);
  const mediaReduced = useMediaQuery(MEDIA.reducedMotion);
  const prefersReduced = REDUCED ?? mediaReduced;

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const depthX = useSpring(pointerX, DEPTH_SPRING);
  const depthY = useSpring(pointerY, DEPTH_SPRING);
  const firstX = useTransform(depthX, (value) => value * -MOTION.depth.first);
  const firstY = useTransform(
    depthY,
    (value) => value * -MOTION.depth.first * 0.4
  );
  const lastX = useTransform(depthX, (value) => value * -MOTION.depth.last);
  const lastY = useTransform(
    depthY,
    (value) => value * -MOTION.depth.last * 0.3
  );
  const portraitX = useTransform(
    depthX,
    (value) => value * MOTION.depth.portrait
  );

  const spotX = useMotionValue(0);
  const spotY = useMotionValue(0);
  const spotRadius = useMotionValue(0);
  const spotCentreX = useSpring(spotX, SPOT_SPRING);
  const spotCentreY = useSpring(spotY, SPOT_SPRING);
  const spotXVar = useMotionTemplate`${spotCentreX}px`;
  const spotYVar = useMotionTemplate`${spotCentreY}px`;
  const spotRadiusVar = useMotionTemplate`${spotRadius}px`;

  const { delays, spotlight } = MOTION;
  const depthActive = finePointer && !reduceMotion;
  const spotActive = depthActive && composition && spotReady;
  const started = opened || prefersReduced;
  const cursorActive = finePointer && !prefersReduced;

  const spotStyle = {
    "--ea-spot-x": spotXVar,
    "--ea-spot-y": spotYVar,
    "--ea-spot-r": spotRadiusVar,
  } as MotionStyle;

  useEffect(() => {
    if (!started) return;
    const timer = window.setTimeout(
      () => setSpotReady(true),
      spotlight.readyAfter * 1000
    );
    return () => window.clearTimeout(timer);
  }, [started, spotlight.readyAfter]);

  const handleSplashOpen = useCallback(() => setOpened(true), []);

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (!depthActive) return;

    pointerX.set((event.clientX / window.innerWidth) * 2 - 1);
    pointerY.set((event.clientY / window.innerHeight) * 2 - 1);

    if (!spotActive || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (!spotOpenRef.current) {
      spotOpenRef.current = true;

      if (spotRadius.get() < 1) {
        spotCentreX.jump(x);
        spotCentreY.jump(y);
      }

      animate(spotRadius, spotlight.radius, { duration: 0.6, ease: EASE });
    }

    spotX.set(x);
    spotY.set(y);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
    spotOpenRef.current = false;
    animate(spotRadius, 0, { duration: 0.45, ease: EASE });
  };

  return (
    <section
      ref={sectionRef}
      id="home"
      aria-label={`${NAME.first} ${NAME.last}`}
      className={cn(
        "ea-hero bg-ea-page text-ea-ink font-ea-sans relative pt-20",
        cursorActive && "ea-has-cursor"
      )}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <AuthorInkFilters />
      {cursorActive && <InkCursor />}
      {!prefersReduced && <InkSplash onOpen={handleSplashOpen} />}

      <IntroContext.Provider value={started}>
        <div className="ea-wrap ea-stage">
          <m.div ref={canvasRef} className="ea-canvas" style={spotStyle}>
            <div className="ea-figure">
              <div className="ea-layer ea-layer-name ea-layer-base">
                <h1 className="ea-name font-ea-display font-black uppercase">
                  <span className="sr-only">{`${NAME.first} ${NAME.last}`}</span>

                  <m.span
                    className="ea-name-first text-ea-accent"
                    style={{ x: firstX, y: firstY }}
                  >
                    <MaskedWord
                      text={NAME.first}
                      delay={delays.first}
                      from="below"
                    />
                  </m.span>
                  <m.span
                    className="ea-name-last text-ea-ink"
                    style={{ x: lastX, y: lastY }}
                  >
                    <MaskedWord
                      text={NAME.last}
                      delay={delays.last}
                      from="above"
                      reverse
                    />
                  </m.span>
                </h1>
              </div>

              {spotActive && (
                <div aria-hidden className="ea-layer ea-layer-name ea-layer-ink">
                  <div className="ea-name font-ea-display font-black uppercase">
                    <m.span
                      className="ea-name-first ea-ink-first"
                      style={{ x: firstX, y: firstY }}
                    >
                      {NAME.first}
                    </m.span>
                    <m.span
                      className="ea-name-last ea-ink-last"
                      style={{ x: lastX, y: lastY }}
                    >
                      {NAME.last}
                    </m.span>
                  </div>
                </div>
              )}

              <div className="ea-layer ea-layer-portrait ea-layer-base">
                {IMAGES.portrait && (
                  <m.img
                    src={IMAGES.portrait.src}
                    alt={IMAGES.portrait.alt}
                    width={IMAGES.portrait.width}
                    height={IMAGES.portrait.height}
                    fetchPriority="high"
                    decoding="async"
                    className="ea-portrait origin-bottom rounded-3xl object-cover"
                    style={{ x: portraitX }}
                    initial={{ clipPath: "inset(100% 0% 0% 0%)", scale: 1.06 }}
                    animate={
                      started
                        ? { clipPath: "inset(0% 0% 0% 0%)", scale: 1 }
                        : undefined
                    }
                    transition={reveal(reduceMotion, delays.portrait, 1.3)}
                  />
                )}
              </div>

              {spotActive && IMAGES.portrait && (
                <div
                  aria-hidden
                  className="ea-layer ea-layer-portrait ea-layer-ink"
                >
                  <m.img
                    src={IMAGES.portrait.src}
                    alt=""
                    width={IMAGES.portrait.width}
                    height={IMAGES.portrait.height}
                    decoding="async"
                    className="ea-portrait ea-ink-portrait rounded-3xl object-cover"
                    style={{ x: portraitX }}
                  />
                </div>
              )}
            </div>

            <AuthorIntro />
          </m.div>
        </div>
      </IntroContext.Provider>
    </section>
  );
};

const FILL = { width: "100%" } as const;

const BLOCK_CSS = `/* Brand Design System tokens scoped to EliasHero */
[data-slot='elias'],
.ea-hero {
  --color-ea-page: #0A0A0C;
  --color-ea-accent: rgb(194, 253, 65);
  --color-ea-ink: #FFFFFF;
  --color-ea-muted: #A1A1AA;
  --color-ea-paper: #131316;

  --font-ea-display: var(--font-display-family, 'Geist', ui-sans-serif, system-ui, sans-serif);
  --font-ea-sans: var(--font-body-family, 'Geist', ui-sans-serif, system-ui, sans-serif);
  --font-ea-mono: var(--font-mono-family, 'Geist Mono', ui-monospace, monospace);
}

@layer utilities {
  .bg-ea-page { background-color: var(--color-ea-page); }
  .bg-ea-ink { background-color: var(--color-ea-ink); }
  .bg-ea-accent { background-color: var(--color-ea-accent); }
  .text-ea-page { color: var(--color-ea-page); }
  .text-ea-page\\/70 { color: color-mix(in oklab, var(--color-ea-page) 70%, transparent); }
  .text-ea-ink { color: var(--color-ea-ink); }
  .text-ea-accent { color: var(--color-ea-accent); }
  .text-ea-muted { color: var(--color-ea-muted); }
  .border-ea-accent { border-color: var(--color-ea-accent); }
  .ring-ea-page { --tw-ring-color: var(--color-ea-page); }
  .font-ea-display { font-family: var(--font-ea-display); }
  .font-ea-sans { font-family: var(--font-ea-sans); }
  .font-ea-mono { font-family: var(--font-ea-mono); }
}

.ea-hero {
  --ea-gutter: 16px;
  --ea-w: min(100cqw - 2 * var(--ea-gutter), 1440px);
  container-type: inline-size;
  min-height: 100svh;
  overflow: clip;
}

@media (min-width: 640px) {
  .ea-hero { --ea-gutter: 24px; }
}

@media (min-width: 1024px) {
  .ea-hero { --ea-gutter: 40px; }
}

.ea-wrap {
  width: var(--ea-w);
  margin-inline: auto;
}

.ea-stage {
  padding-block: 12px 40px;
}

.ea-canvas {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas:
    'figure'
    'intro';
  row-gap: 40px;
}

.ea-figure {
  grid-area: figure;
  position: relative;
  container-type: inline-size;
}

.ea-layer {
  display: contents;
}

.ea-ink-first,
.ea-ink-last {
  color: var(--color-ea-accent);
  filter: url(#ea-ink-outline);
}

.ea-ink-last {
  color: var(--color-ea-ink);
}

.ea-ink-portrait {
  filter: grayscale(1) contrast(1.15);
}

.ea-name {
  position: relative;
  display: flex;
  flex-direction: column;
  line-height: 0.8;
  --ea-mask-top: 0.015em;
  --ea-mask-bottom: 0.015em;
}

.ea-name-first,
.ea-name-last {
  letter-spacing: 0.02em;
}

.ea-letter-mask {
  clip-path: inset(var(--ea-mask-top) -0.25em var(--ea-mask-bottom) -0.25em);
}

.ea-name-first {
  font-size: 19.5cqw;
  margin-left: -0.039em;
}

.ea-name-last {
  align-self: flex-end;
  font-size: 22.3cqw;
  margin-right: -0.05em;
}

.ea-figure::after {
  content: '';
  display: block;
  width: 64cqw;
  height: 60cqw;
  margin: 3cqw 0 0 auto;
  border-radius: 10px 10px 0 0;
  background: var(--color-ea-paper);
}

.ea-portrait {
  position: absolute;
  z-index: 1;
  top: 9cqw;
  left: 0;
  right: 0;
  margin-inline: auto;
  height: calc(100% - 9cqw);
  width: auto;
  max-width: none;
}

.ea-intro { grid-area: intro; max-width: 30rem; }

.ea-intro-roles {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75em;
  font-size: 16px;
  letter-spacing: 0.2em;
  margin-bottom: 14px;
}

.ea-intro-headline {
  font-size: 24px;
  line-height: 1.14;
  letter-spacing: -0.01em;
  margin-bottom: 22px;
}

.ea-intro-rule {
  width: 52px;
  height: 2px;
  margin-bottom: 22px;
}

.ea-intro-description {
  font-size: 15px;
  line-height: 1.55;
}

.ea-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-block: 22px 14px;
  font-size: clamp(13px, 1.05vw, 16px);
}

.ea-actions a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45em;
  min-height: 44px;
  padding: 0.8em 1.2em;
  border-radius: 999px;
  border: 1px solid rgb(255 255 255 / 22%);
  color: var(--color-ea-ink);
  font-weight: 600;
  transition: background-color 180ms, border-color 180ms;
}

.ea-actions .ea-primary {
  background: var(--color-ea-accent);
  color: var(--color-ea-page);
  border-color: transparent;
}

.ea-actions a:hover { border-color: var(--color-ea-accent); }
.ea-actions .ea-primary:hover { background: var(--color-ea-ink); }
.ea-actions a:focus-visible { outline: 2px solid var(--color-ea-accent); outline-offset: 4px; }

@media (min-width: 640px) {
  .ea-figure::after { height: 48cqw; }
}

@media (min-width: 1024px) and (min-aspect-ratio: 5/4) {
  .ea-hero {
    display: grid;
    grid-template-rows: 1fr;
  }

  .ea-stage {
    position: relative;
    min-height: max(630px, calc(var(--ea-w) * 0.54));
    padding: 0;
  }

  .ea-canvas {
    --ea-u: max(min(100cqw / 1280, (100cqh - 40px) / 621), 100cqw / 1600);
    --ea-slack: max(0px, 100cqh - 685 * var(--ea-u));
    --ea-head: calc(55 * var(--ea-u));
    --ea-portrait-max: max(738 * var(--ea-u), 640px);
    --ea-portrait-left: max(100cqw - 1070 * var(--ea-u), 221px);
    --ea-top: max(10 * var(--ea-u) + var(--ea-slack) * 0.15, 100cqh - var(--ea-portrait-max) - var(--ea-head));
    --ea-portrait-h: min(100cqh - var(--ea-top) - var(--ea-head), var(--ea-portrait-max));
    --ea-last-top: calc(var(--ea-top) + 242 * var(--ea-u));
    --ea-last-base: calc(var(--ea-top) + 406 * var(--ea-u));
    position: absolute;
    inset: 0;
    display: block;
    container-type: size;
  }

  .ea-figure { display: contents; }

  .ea-layer {
    position: absolute;
    inset: 0;
    display: block;
    pointer-events: none;
  }

  .ea-layer-name { z-index: 0; }
  .ea-layer-portrait { z-index: 2; }

  .ea-layer-base {
    --ea-spot: radial-gradient(
      circle var(--ea-spot-r, 0px) at var(--ea-spot-x, 0px) var(--ea-spot-y, 0px),
      transparent calc(var(--ea-spot-r, 0px) - 1px),
      #000 calc(var(--ea-spot-r, 0px) + 1px)
    );
    mask-image: var(--ea-spot);
    -webkit-mask-image: var(--ea-spot);
  }

  .ea-layer-ink {
    --ea-spot: radial-gradient(
      circle var(--ea-spot-r, 0px) at var(--ea-spot-x, 0px) var(--ea-spot-y, 0px),
      #000 calc(var(--ea-spot-r, 0px) + 1px),
      transparent calc(var(--ea-spot-r, 0px) + 2px)
    );
    mask-image: var(--ea-spot);
    -webkit-mask-image: var(--ea-spot);
  }

  .ea-name {
    --ea-mask-top: 0.115em;
    --ea-mask-bottom: 0.115em;
    position: static;
    display: block;
    line-height: 1;
  }

  .ea-name-first,
  .ea-name-last {
    position: absolute;
    white-space: nowrap;
  }

  .ea-name-first {
    top: calc(var(--ea-top) - 0.136em);
    left: 0;
    right: 0;
    margin-inline: auto;
    width: fit-content;
    font-size: min(19.5cqw, 302 * var(--ea-u));
  }

  .ea-name-last {
    top: calc(var(--ea-last-top) - 0.136em);
    right: 4cqw;
    margin: 0;
    font-size: calc(225 * var(--ea-u));
  }

  .ea-figure::after { display: none; }

  .ea-portrait {
    z-index: 2;
    top: calc(100% - var(--ea-portrait-h));
    left: 0;
    right: 0;
    margin-inline: auto;
    height: var(--ea-portrait-h);
  }

  .ea-intro {
    position: absolute;
    z-index: 3;
    top: calc(var(--ea-last-top) + 44 * var(--ea-u));
    left: calc(32 * var(--ea-u));
    width: max(310px, 350 * var(--ea-u));
  }

  .ea-intro-roles {
    gap: 0.4em 0.55em;
    font-size: max(16px, 18 * var(--ea-u));
    letter-spacing: 0.15em;
    margin-bottom: calc(18 * var(--ea-u));
  }

  .ea-intro-headline {
    font-size: max(19px, 26 * var(--ea-u));
    line-height: 1.12;
    margin-bottom: calc(26 * var(--ea-u));
  }

  .ea-intro-rule {
    width: calc(52 * var(--ea-u));
    margin-bottom: calc(26 * var(--ea-u));
  }

  .ea-intro-description {
    font-size: max(14px, 15.5 * var(--ea-u));
    line-height: 1.6;
    text-wrap: pretty;
  }

}

.ea-link { position: relative; }

@media (hover: hover) {
  .ea-link::after {
    content: '';
    position: absolute;
    inset-inline: 0;
    bottom: calc(50% - 0.95em);
    height: 1px;
    background: currentColor;
    transform: scaleX(0);
    transform-origin: right;
    transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .ea-link:hover::after {
    transform: scaleX(1);
    transform-origin: left;
  }
}

.ea-splash-name {
  width: min(88vw, 130svh);
  max-height: 70%;
  height: auto;
  overflow: visible;
}

@media (prefers-reduced-motion: reduce) {
  .ea-splash { display: none; }
}

.ea-has-cursor,
.ea-has-cursor * {
  cursor: none;
}
`;

export function EliasHero({
  name = { first: "", last: "" },
  intro = { roles: [], headline: [], description: "" },
  portrait,
  socialLinks = [],
  motion,
  splash,
  reducedMotion,
  className,
}: EliasProps) {
  const value: EliasContextValue = {
    NAME: name,
    INTRO: intro,
    IMAGES: { portrait },
    SOCIAL_LINKS: socialLinks,
    MOTION: {
      ...DEFAULT_MOTION,
      ...motion,
      delays: { ...DEFAULT_MOTION.delays, ...motion?.delays },
      depth: { ...DEFAULT_MOTION.depth, ...motion?.depth },
      spotlight: { ...DEFAULT_MOTION.spotlight, ...motion?.spotlight },
      cursor: { ...DEFAULT_MOTION.cursor, ...motion?.cursor },
    },
    SPLASH: { ...DEFAULT_SPLASH, ...splash },
    REDUCED: reducedMotion,
  };

  return (
    <EliasContext.Provider value={value}>
      <LazyMotion features={domAnimation}>
        <style
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: BLOCK_CSS }}
        />
        <div
          data-slot="elias"
          className={cn("bg-ea-page", className)}
          style={FILL}
        >
          <HeroSection />
        </div>
      </LazyMotion>
    </EliasContext.Provider>
  );
}

export default EliasHero;
