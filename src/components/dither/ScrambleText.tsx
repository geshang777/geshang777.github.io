import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { prefersReducedMotion } from '../../lib/dither';

export type ScrambleMode = 'dither' | 'blocks' | 'glyphs';
export type ScrambleTrigger = 'mount' | 'in-view' | 'hover' | 'change';
export type ScrambleCaret = 'none' | 'running' | 'always';
export type ScrambleTextTag = 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';

export interface ScrambleTextProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'children' | 'color'> {
  children: string;
  as?: ScrambleTextTag;
  trigger?: ScrambleTrigger;
  /** Also replay cleanly when hovered after settling */
  replayOnHover?: boolean;
  mode?: ScrambleMode;
  characters?: string;
  color?: string;
  duration?: number;
  stagger?: number;
  delay?: number;
  speed?: number;
  rate?: number;
  caret?: ScrambleCaret;
  cell?: number;
  onComplete?: () => void;
}

type Phase = 'wait' | 'old' | 'block' | 'glyph' | 'done';

interface Run {
  start: number | null;
  from: string | null;
  keepSame: boolean;
  ticks: number[];
}

interface Timing {
  duration: number;
  stagger: number;
  delay: number;
  rate: number;
}

interface Word {
  space: string;
  slots: { char: string; index: number; order: number }[];
}

// Authentic 4×4 Bayer rank matrix (0..15) for progressive SVG dither masks
const BAYER_4X4_RANKS = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

const LEVELS = 16;

function buildDitherMask(density: number): string {
  const count = Math.round(Math.max(0, Math.min(1, density)) * LEVELS);
  if (count <= 0) {
    return 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%274%27 height=%274%27/%3E")';
  }
  const rects: string[] = [];
  for (let i = 0; i < 16; i++) {
    if (BAYER_4X4_RANKS[i] < count) {
      const x = i % 4;
      const y = Math.floor(i / 4);
      rects.push(`%3Crect x=%27${x}%27 y=%27${y}%27 width=%271%27 height=%271%27 fill=%27%23000%27/%3E`);
    }
  }
  return `url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%274%27 height=%274%27 shape-rendering=%27crispEdges%27%3E${rects.join('')}%3C/svg%3E")`;
}

const MASKS = Array.from({ length: LEVELS + 1 }, (_, level) =>
  buildDitherMask(level / LEVELS)
);

const jitter = (index: number) => {
  const s = Math.sin(index * 91.17 + 7.31) * 43_758.5453;
  return s - Math.floor(s);
};

const easeOut = (t: number) => 1 - (1 - t) ** 3;

const pick = (pool: readonly string[]) =>
  pool[Math.floor(Math.random() * pool.length)] ?? '';

const glyphPool = (text: string, characters: string | undefined) => {
  const source = characters ?? text.replace(/\s/gu, '');
  const pool = [...new Set(source)];
  return pool.length >= 4 ? pool : [...pool, ...'0123456789'];
};

function slotFrame(
  order: number,
  elapsed: number,
  mode: ScrambleMode,
  timing: Timing,
  before: Phase
): { phase: Phase; level: number } {
  const offset = (jitter(order) - 0.5) * timing.stagger * 1.4;
  const start = Math.max(0, timing.delay + order * timing.stagger + offset);
  const progress = (elapsed - start) / timing.duration;
  if (progress < 0) return { level: 0, phase: before };
  if (progress >= 1) return { level: LEVELS, phase: 'done' };
  if (mode === 'glyphs') return { level: 0, phase: 'glyph' };
  if (mode === 'blocks') {
    return {
      level: Math.max(1, Math.round(easeOut(progress) * 13)),
      phase: 'block',
    };
  }
  // dither: block thickens through Bayer levels over first 60%, then glyphs flicker
  if (progress < 0.6) {
    return {
      level: Math.max(1, Math.round(easeOut(progress / 0.6) * 12)),
      phase: 'block',
    };
  }
  return { level: 0, phase: 'glyph' };
}

function setMask(block: Element | null | undefined, level: number) {
  if (!(block instanceof HTMLElement)) return;
  const shimmer = Math.round(Math.random() * 2 - 1);
  const image = MASKS[Math.min(14, Math.max(1, level + shimmer))] ?? 'none';
  block.style.maskImage = image;
  block.style.setProperty('-webkit-mask-image', image);
}

function splitWords(text: string): Word[] {
  let index = 0;
  let order = 0;
  return text.split(/(\s+)/u).map((part) => {
    if (part === '' || part.trim() === '') {
      index += [...part].length;
      return { slots: [], space: part };
    }
    const slots = [...part].map((char) => {
      const slot = { char, index, order };
      index += 1;
      order += 1;
      return slot;
    });
    return { slots, space: '' };
  });
}

/**
 * Exact adaptation of dithercn.dev/docs/text/scramble-text:
 * Zero-layout-shift decode where each character resolves through thickening 4×4 Bayer
 * dithered blocks, flickering glyphs, and a smooth accent-to-foreground settle.
 */
export const ScrambleText: React.FC<ScrambleTextProps> = ({
  as: Tag = 'span',
  children,
  trigger = 'mount',
  replayOnHover = false,
  mode = 'dither',
  characters,
  color = 'var(--dither-ink)',
  duration = 560,
  stagger = 48,
  delay = 0,
  speed = 1,
  rate = 20,
  caret = 'none',
  cell,
  onComplete,
  className = '',
  style,
  ...rest
}) => {
  const ref = useRef<HTMLElement | null>(null);
  const setRef = useCallback((node: HTMLElement | null) => {
    ref.current = node;
  }, []);
  const overlayRef = useRef<HTMLSpanElement | null>(null);
  const caretRef = useRef<HTMLSpanElement | null>(null);
  const slotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const runRef = useRef<Run>({
    from: null,
    keepSame: false,
    start: null,
    ticks: [],
  });

  const reducedMotion = useMemo(() => prefersReducedMotion(), []);
  const [inView, setInView] = useState(trigger === 'mount');
  const [running, setRunning] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const playedRef = useRef(false);
  const completeRef = useRef(onComplete);
  const runningRef = useRef(false);
  runningRef.current = running;

  useEffect(() => {
    completeRef.current = onComplete;
  });

  const chars = useMemo(() => [...children], [children]);
  const words = useMemo(() => splitWords(children), [children]);
  const pool = useMemo(() => glyphPool(children, characters), [children, characters]);
  const pace = Math.max(0.05, speed);
  const timing = useMemo<Timing>(
    () => ({
      delay: delay / pace,
      duration: Math.max(1, duration / pace),
      rate: rate * pace,
      stagger: stagger / pace,
    }),
    [delay, duration, pace, rate, stagger]
  );

  const play = useCallback(
    (from: string | null, keepSame: boolean, overrideDelay?: number) => {
      playedRef.current = true;
      setWaiting(false);
      if (reducedMotion) return;
      runRef.current = {
        from,
        keepSame,
        start: overrideDelay !== undefined ? -overrideDelay / 1000 : null,
        ticks: [],
      };
      setRunning(true);
    },
    [reducedMotion]
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || trigger !== 'in-view') return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
        }
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [trigger]);

  useLayoutEffect(() => {
    const reveals = trigger === 'mount' || trigger === 'in-view';
    if (!(reducedMotion || playedRef.current) && reveals) {
      setWaiting(true);
    }
    // Only wait on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (playedRef.current) return;
    if (trigger === 'mount' || (trigger === 'in-view' && inView)) {
      play(null, false);
    }
  }, [inView, play, trigger]);

  useEffect(() => {
    const el = ref.current;
    if ((!replayOnHover && trigger !== 'hover') || !el) return;
    const host = el.closest('a, button, [role=button]') ?? el;
    const replay = () => {
      if (runningRef.current) return;
      // On hover replay, start immediately (no mount delay) from current letters
      runRef.current = {
        from: children,
        keepSame: false,
        start: null,
        ticks: [],
      };
      setRunning(true);
    };
    host.addEventListener('pointerenter', replay);
    host.addEventListener('focusin', replay);
    return () => {
      host.removeEventListener('pointerenter', replay);
      host.removeEventListener('focusin', replay);
    };
  }, [children, replayOnHover, trigger]);

  const previousRef = useRef(children);
  useEffect(() => {
    if (previousRef.current !== children) {
      const from = previousRef.current;
      previousRef.current = children;
      play(from, true);
    }
  }, [children, play]);

  // Size the Bayer dither cells cleanly to the computed font size
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const updateCell = () => {
      const fontSize = Number.parseFloat(getComputedStyle(el).fontSize) || 16;
      el.style.setProperty(
        '--scramble-cell',
        `${cell ?? Math.max(1, Math.round(fontSize / 22))}px`
      );
    };
    updateCell();
    const ro = new ResizeObserver(updateCell);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cell, running]);

  const placeCaret = useCallback((lead: number, visible: boolean) => {
    const node = caretRef.current;
    const slot = slotRefs.current[lead];
    if (!node) return;
    if (!slot || !visible) {
      node.style.opacity = '0';
      return;
    }
    const height = slot.offsetHeight * 0.8;
    node.style.opacity = '1';
    node.style.height = `${height}px`;
    node.style.transform = `translate(${slot.offsetLeft + slot.offsetWidth}px, ${
      slot.offsetTop + (slot.offsetHeight - height) / 2
    }px)`;
  }, []);

  const lastSlot = useMemo(() => {
    for (let i = chars.length - 1; i >= 0; i--) {
      if (chars[i].trim() !== '') return i;
    }
    return -1;
  }, [chars]);

  useLayoutEffect(() => {
    if (running || caret !== 'always') return;
    const park = () => placeCaret(lastSlot, !waiting);
    park();
    const overlay = overlayRef.current;
    if (!overlay) return;
    const ro = new ResizeObserver(park);
    ro.observe(overlay);
    return () => ro.disconnect();
  }, [caret, lastSlot, placeCaret, running, waiting, children]);

  // 60fps animation frame loop while running
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let prevTime = 0;
    const isHoverReplay = runRef.current.from !== null;
    const effectiveTiming: Timing = isHoverReplay
      ? { ...timing, delay: 0 }
      : timing;
    const interval = 1 / Math.max(1, effectiveTiming.rate);
    const visibleCount = chars.filter((c) => c.trim() !== '').length;

    const tick = (nowMs: number) => {
      const timeSec = nowMs / 1000;
      const delta = prevTime ? Math.min(0.1, timeSec - prevTime) : 1 / 60;
      prevTime = timeSec;

      const run = runRef.current;
      if (run.start === null) {
        run.start = timeSec;
      }
      const elapsed = (timeSec - run.start) * 1000;

      let settled = 0;
      let lead = -1;

      for (const word of words) {
        for (const { char, index, order } of word.slots) {
          const slot = slotRefs.current[index];
          const old = run.from?.[index];
          if (!slot || (run.keepSame && old === char)) {
            if (slot) slot.dataset.phase = 'done';
            settled += 1;
            continue;
          }
          const before: Phase =
            old === undefined || old.trim() === '' ? 'wait' : 'old';
          const frame = slotFrame(order, elapsed, mode, effectiveTiming, before);
          slot.dataset.phase = frame.phase;
          const [, block, glyph] = slot.children;
          const accTick = (run.ticks[index] ?? Infinity) + delta;
          if (frame.phase === 'old' && glyph) {
            glyph.textContent = old ?? '';
          } else if (accTick < interval) {
            run.ticks[index] = accTick;
          } else {
            run.ticks[index] = 0;
            if (frame.phase === 'glyph' && glyph) {
              glyph.textContent = pick(pool);
            } else if (frame.phase === 'block') {
              setMask(block, frame.level);
            }
          }

          if (frame.phase === 'done') {
            settled += 1;
          } else if (frame.phase === 'block' || frame.phase === 'glyph') {
            lead = Math.max(lead, index);
          }
        }
      }

      placeCaret(lead, caret !== 'none' && lead !== -1);

      if (settled >= visibleCount) {
        for (const slot of slotRefs.current) {
          if (slot) slot.dataset.phase = 'idle';
        }
        setRunning(false);
        completeRef.current?.();
        return;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, chars, words, mode, timing, pool, caret, placeCaret]);

  const rootStyle: React.CSSProperties & { '--scramble-color'?: string } = {
    '--scramble-color': color,
    ...style,
  };

  const showOverlay = running || caret === 'always';
  let rootState = 'idle';
  if (running) rootState = 'running';
  else if (waiting) rootState = 'waiting';

  return (
    <Tag
      {...rest}
      ref={setRef as React.Ref<never>}
      data-state={rootState}
      className={`inline-grid [font-kerning:none] [font-variant-ligatures:none] ${className}`}
      style={rootStyle}
    >
      <span className={`[grid-area:1/1] ${running || waiting ? 'text-transparent' : ''}`}>
        {children}
      </span>

      {showOverlay && (
        <span
          ref={overlayRef}
          aria-hidden="true"
          className="pointer-events-none relative [grid-area:1/1] select-none"
        >
          {words.map((word, wordIndex) =>
            word.space === '' ? (
              <span key={wordIndex} className="whitespace-nowrap">
                {word.slots.map(({ char, index }) => (
                  <span
                    key={index}
                    ref={(node) => {
                      slotRefs.current[index] = node;
                    }}
                    data-phase={running ? 'wait' : 'idle'}
                    className="group/slot inline-grid items-baseline justify-items-center [grid-template-areas:'s']"
                  >
                    <span className="[grid-area:s] invisible text-[var(--scramble-color)] transition-colors duration-700 ease-out group-data-[phase=done]/slot:visible group-data-[phase=done]/slot:text-current">
                      {char}
                    </span>
                    <span className="[grid-area:s] hidden h-[0.7em] w-[82%] bg-[var(--scramble-color)] group-data-[phase=block]/slot:block [mask-repeat:repeat] [mask-size:calc(var(--scramble-cell)*4)] [-webkit-mask-repeat:repeat] [-webkit-mask-size:calc(var(--scramble-cell)*4)]" />
                    <span className="[grid-area:s] hidden whitespace-pre text-[var(--scramble-color)] opacity-85 group-data-[phase=glyph]/slot:block group-data-[phase=old]/slot:block group-data-[phase=old]/slot:text-current group-data-[phase=old]/slot:opacity-45" />
                  </span>
                ))}
              </span>
            ) : (
              word.space
            )
          )}

          {caret !== 'none' && (
            <span
              ref={caretRef}
              className={`absolute top-0 left-0 w-[max(2px,0.06em)] bg-[var(--scramble-color)] opacity-0 ${
                !running ? 'motion-safe:[animation:dcn-caret_1.1s_steps(1)_infinite]' : ''
              }`}
            />
          )}
        </span>
      )}
    </Tag>
  );
};
