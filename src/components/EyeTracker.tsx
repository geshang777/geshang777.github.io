import React, { useEffect, useId, useRef, useState } from 'react';

interface EyeTrackerProps {
  theme: 'dark' | 'light';
  onReturnHome: () => void;
  size?: number;
  follow?: number;
  bounce?: number;
  eyeScale?: number;
}

const R = 50;
const GAP = 0.19;
const TILT = 64;
const CUBE_PATH =
  'M30 6 H70 A24 24 0 0 1 94 30 V70 A24 24 0 0 1 70 94 H30 A24 24 0 0 1 6 70 V30 A24 24 0 0 1 30 6 Z';

const SLANT_EYE = { w: 9, h: 15, r: 4.5 };

// Authentic bencho.dev/blocks/eye-tracker poke quips & bubble tints
const LINES = [
  'Hey, I see you.',
  'Boop.',
  'That tickles.',
  'Hi there!',
  'Stop poking me.',
  "I'm watching you.",
  'Again? Okay.',
  'You found me.',
];
const TINTS = ['#3b5bff', '#179c52', '#e0307f'];
const KEY_MS = 38;
const HOLD_MS = 1500;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Faithful adaptation of bencho.dev/blocks/eye-tracker (Watcher):
 * - Localized gaze tracking around the navbar (returns smoothly to center outside the zone)
 * - Spherical 3D foreshortening, diagonal tilt, damped spring settling, and natural blinking
 * - On the Home cover: clicking pokes the character with a typing speech bubble
 * - On inner sections: clicking smoothly returns to the Home cover
 */
export const EyeTracker: React.FC<EyeTrackerProps> = ({
  theme,
  onReturnHome,
  size = 28,
  follow = 56,
  bounce = 30,
  eyeScale = 1.4,
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const eyeRefs = useRef<(SVGGElement | null)[]>([]);
  const blinkTriggerRef = useRef<(() => void) | null>(null);
  const clipId = `eyt-clip-${useId().replace(/:/g, '')}`;

  // Poke speech bubble state
  const [typed, setTyped] = useState('');
  const [talking, setTalking] = useState(false);
  const [tint, setTint] = useState(TINTS[0]);
  const turnRef = useRef(0);
  const lastLineRef = useRef(-1);

  useEffect(() => {
    return () => {
      turnRef.current++;
    };
  }, []);

  // Dismiss bubble cleanly if the user scrolls away from Home
  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > 48) {
        turnRef.current++;
        setTalking(false);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const poke = async () => {
    const mine = ++turnRef.current;
    const pool = LINES.map((_, i) => i).filter((i) => i !== lastLineRef.current);
    const idx = pool[Math.floor(Math.random() * pool.length)];
    lastLineRef.current = idx;
    const line = LINES[idx];
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

    setTint(TINTS[Math.floor(Math.random() * TINTS.length)]);
    setTyped('');
    setTalking(true);

    for (let k = 1; k <= line.length; k++) {
      await wait(KEY_MS + Math.random() * 30);
      if (mine !== turnRef.current) return;
      setTyped(line.slice(0, k));
    }
    await wait(HOLD_MS);
    if (mine !== turnRef.current) return;
    setTalking(false);
  };

  const eye = {
    w: SLANT_EYE.w * eyeScale,
    h: SLANT_EYE.h * eyeScale,
    r: SLANT_EYE.r * eyeScale,
  };

  useEffect(() => {
    const el = buttonRef.current;
    if (!el) return;

    const still = prefersReducedMotion();
    const state = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
    let raf = 0;
    let prev = 0;
    let blink = 0;
    let nextBlink = performance.now() + 2200;

    blinkTriggerRef.current = () => {
      blink = performance.now();
      nextBlink = blink + 2600 + Math.random() * 3200;
    };

    const draw = (now: number) => {
      let lid = 1;
      if (now > nextBlink) {
        blink = now;
        nextBlink = now + 2600 + Math.random() * 3200;
      }
      const since = now - blink;
      if (since >= 0 && since < 160) {
        lid = 1 - 0.9 * Math.sin((since / 160) * Math.PI);
      }

      const as = (v: number) => Math.asin(clamp(v, -0.92, 0.92));
      const yaw = as(state.x);
      const pitch = -as(state.y);
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const tilt = TILT * state.x * state.y;
      const g0 = GAP * Math.max(1, eyeScale * 0.8);

      [-g0, g0].forEach((x0, i) => {
        const g = eyeRefs.current[i];
        if (!g) return;
        const z0 = Math.sqrt(1 - x0 * x0);
        const x1 = x0 * cy + z0 * sy;
        const z1 = -x0 * sy + z0 * cy;
        const y2 = -z1 * sp;
        const z2 = z1 * cp;

        const near = clamp(z2, 0, 1);
        const k = 0.45 + 0.55 * near;
        const sx = k * (0.7 + 0.3 * near);

        const w = eye.w * sx;
        const h = Math.max(0.6, eye.h * k * lid);
        const rect = g.firstElementChild as SVGRectElement | null;
        if (rect) {
          rect.setAttribute('x', (-w / 2).toFixed(2));
          rect.setAttribute('y', (-h / 2).toFixed(2));
          rect.setAttribute('width', w.toFixed(2));
          rect.setAttribute('height', h.toFixed(2));
          rect.setAttribute('rx', Math.min(eye.r, w / 2, h / 2).toFixed(2));
        }
        g.setAttribute(
          'transform',
          `translate(${(50 + x1 * R).toFixed(2)} ${(50 + y2 * R).toFixed(2)}) rotate(${tilt.toFixed(2)})`
        );
        g.style.opacity = z2 < 0.05 ? '0' : '1';
      });
    };

    let seen = true;
    const tick = (now: number) => {
      if (!seen || document.hidden) {
        raf = 0;
        prev = 0;
        return;
      }
      const dt = prev ? Math.min(2.5, (now - prev) / 16.67) : 1;
      prev = now;
      if (still) {
        state.x = state.tx;
        state.y = state.ty;
      } else {
        const k = 0.06;
        const d = 0.34 - (clamp(bounce, 0, 100) / 100) * 0.22;
        state.vx += ((state.tx - state.x) * k - state.vx * d) * dt;
        state.vy += ((state.ty - state.y) * k - state.vy * d) * dt;
        state.x += state.vx * dt;
        state.y += state.vy * dt;
      }
      draw(now);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    const resume = () => {
      if (!raf && seen && !document.hidden) {
        raf = requestAnimationFrame(tick);
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      resume();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', resume);

    // Localized tracking range: active only within the top 1/3 of the viewport.
    // Moving below the upper third smoothly relaxes the gaze back to center.
    const aim = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const topThirdLimit = window.innerHeight / 3;

      if (e.clientY > topThirdLimit) {
        state.tx = 0;
        state.ty = 0;
        return;
      }

      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy) || 1;
      const reach = Math.max(140, Math.min(window.innerWidth * 0.28, topThirdLimit));
      const far = Math.min(0.58, Math.tanh(dist / reach) * (clamp(follow, 0, 100) / 100) * 1.18);
      state.tx = (dx / dist) * far;
      state.ty = (dy / dist) * far;
    };

    const rest = () => {
      state.tx = 0;
      state.ty = 0;
    };

    window.addEventListener('pointermove', aim, { passive: true });
    document.documentElement.addEventListener('pointerleave', rest);
    window.addEventListener('blur', rest);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pointermove', aim);
      document.documentElement.removeEventListener('pointerleave', rest);
      window.removeEventListener('blur', rest);
    };
  }, [follow, bounce, eyeScale, eye.w, eye.h, eye.r]);

  const bodyFill = theme === 'dark' ? '#2b2c30' : '#17181a';
  const eyeFill = '#fbfbfa';

  const handleClick = () => {
    blinkTriggerRef.current?.();
    if (window.scrollY < 48) {
      // Already on Home cover -> trigger bencho.dev poke dialogue bubble
      void poke();
    } else {
      // On inner sections -> cancel any bubble and smoothly return to Home
      turnRef.current++;
      setTalking(false);
      onReturnHome();
    }
  };

  return (
    <div ref={wrapRef} className="relative inline-flex items-center">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleClick}
        aria-label="Back to home"
        title="Back to top"
        className="group relative inline-flex h-8 w-8 items-center justify-center rounded-full cursor-pointer transition-transform duration-300 ease-[cubic-bezier(0.24,1.34,0.38,1)] hover:scale-[1.06] active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dither-ink)]"
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 100 100"
          className="overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <clipPath id={clipId}>
              <path d={CUBE_PATH} />
            </clipPath>
          </defs>
          <path
            d={CUBE_PATH}
            fill={bodyFill}
            className="transition-colors duration-200"
          />
          <g clipPath={`url(#${clipId})`}>
            {[0, 1].map((i) => (
              <g
                key={i}
                ref={(node) => {
                  eyeRefs.current[i] = node;
                }}
              >
                <rect
                  x={-eye.w / 2}
                  y={-eye.h / 2}
                  width={eye.w}
                  height={eye.h}
                  rx={eye.r}
                  fill={eyeFill}
                />
              </g>
            ))}
          </g>
        </svg>
      </button>

      {/* Authentic bencho.dev poke speech bubble (opens on Home click) */}
      <span
        aria-live="polite"
        style={{
          backgroundColor: tint,
          opacity: talking ? 1 : 0,
          transform: talking ? 'scale(1)' : 'scale(0.85)',
        }}
        className="pointer-events-none absolute left-6 top-[calc(100%+10px)] z-50 inline-flex min-h-[32px] origin-top-left items-center gap-[2px] whitespace-nowrap rounded-[6px_14px_14px_14px] px-3.5 text-[12.5px] font-normal tracking-normal text-white shadow-[0_8px_20px_rgba(0,0,0,0.28),inset_0_-1.5px_0_rgba(0,0,0,0.12)] transition-[opacity,transform,background-color] duration-200 ease-[cubic-bezier(0.24,1.34,0.38,1)]"
      >
        <span>{typed}</span>
        <span
          aria-hidden="true"
          className="inline-block h-[13px] w-[1.5px] rounded-[1px] bg-white/90 [animation:eyt-caret_1s_steps(1)_infinite]"
        />
      </span>
    </div>
  );
};
