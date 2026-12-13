import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import { Github, Mail } from 'lucide-react';
import { PROFILE } from './data/profile';
import { Navbar } from './components/Navbar';
import { WebGLSmoke } from './components/dither/WebGLSmoke';
import { ScrambleText } from './components/dither/ScrambleText';
import { BiographySection } from './components/BiographySection';
import { PublicationsSection } from './components/PublicationsSection';
import { ExperienceAndHonors } from './components/ExperienceAndHonors';
import { ByteDanceLogo, GoogleScholarIcon, TikTokLogo } from './components/BrandLogos';

const PAGE_SECTIONS = ['top', 'biography', 'publications', 'experience', 'education', 'honors'] as const;
const FULL_SLIDE_SECTIONS = ['top', 'biography', 'experience', 'education', 'honors'] as const;
const NAV_SECTIONS = ['biography', 'publications', 'experience', 'education', 'honors'] as const;

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeSection, setActiveSection] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);
  const heroWrapRef = useRef<HTMLDivElement | null>(null);
  const readingVeilRef = useRef<HTMLDivElement | null>(null);
  const heroScrollRef = useRef<number>(0);
  const bodyScrollRef = useRef<number>(0);
  const animRafRef = useRef<number | null>(null);
  const isAnimatingRef = useRef<boolean>(false);
  const settledSlideRef = useRef<string | null>('top');
  const gestureStateRef = useRef<{
    locked: boolean;
    lastEventTime: number;
    prevAbsDelta: number;
    accum: number;
    lockUntil: number;
  }>({
    locked: false,
    lastEventTime: 0,
    prevAbsDelta: 0,
    accum: 0,
    lockUntil: 0,
  });

  // Global scroll progress hairline + window-based Hero handoff (immune to body overflow-x: hidden)
  const { scrollY, scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 360,
    damping: 38,
    restDelta: 0.001,
  });

  const heroScale = useTransform(scrollY, (v) => {
    const vh = typeof window !== 'undefined' ? window.innerHeight || 900 : 900;
    const p = Math.max(0, Math.min(1, v / vh));
    return 1 - p * 0.04;
  });
  const heroOpacity = useTransform(scrollY, (v) => {
    const vh = typeof window !== 'undefined' ? window.innerHeight || 900 : 900;
    const p = Math.max(0, Math.min(1, v / vh));
    return p < 0.78 ? 1 - (p / 0.78) * 0.52 : 0.48 - ((p - 0.78) / 0.22) * 0.34;
  });
  const heroTitleY = useTransform(scrollY, (v) => {
    const vh = typeof window !== 'undefined' ? window.innerHeight || 900 : 900;
    const p = Math.max(0, Math.min(1, v / vh));
    return -44 * p;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
  }, [theme]);

  // Smooth, strictly monotonic easeOutCubic scroll animation (zero overshoot, zero backward jump)
  const animateScrollTo = useCallback((targetY: number, duration = 440) => {
    if (animRafRef.current !== null) {
      cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const clampedTarget = Math.max(0, Math.min(maxScroll, Math.round(targetY)));
    const startY = window.scrollY;
    const delta = clampedTarget - startY;
    if (Math.abs(delta) < 2) {
      window.scrollTo(0, clampedTarget);
      isAnimatingRef.current = false;
      return;
    }

    isAnimatingRef.current = true;
    const startTime = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Smooth easeOutQuart: immediate responsive start, gentle landing
      const eased = 1 - Math.pow(1 - t, 4);
      window.scrollTo(0, Math.round(startY + delta * eased));
      if (t < 1) {
        animRafRef.current = requestAnimationFrame(tick);
      } else {
        window.scrollTo(0, clampedTarget);
        animRafRef.current = null;
        isAnimatingRef.current = false;
      }
    };
    animRafRef.current = requestAnimationFrame(tick);
  }, []);

  const scrollToSectionId = useCallback(
    (sectionId: string, alignBottom = false) => {
      const el = document.getElementById(sectionId);
      if (!el) return;
      settledSlideRef.current = sectionId === 'publications' ? null : sectionId;
      const top = el.getBoundingClientRect().top + window.scrollY;
      if (alignBottom) {
        const bottomTarget = top + el.offsetHeight - window.innerHeight;
        animateScrollTo(Math.max(top, bottomTarget), 440);
      } else {
        animateScrollTo(top, 440);
      }
    },
    [animateScrollTo]
  );

  // Responsive scroll spy for active navbar pill + split Hero/Body scroll feed for Aurora
  useEffect(() => {
    const updateActive = () => {
      const sy = window.scrollY;
      const vh = window.innerHeight;
      const bioEl = document.getElementById('biography');
      const bioTop = bioEl ? bioEl.offsetTop : vh;
      const maxScroll = Math.max(bioTop + 1, document.documentElement.scrollHeight - vh);

      // 0..1 across Hero -> Biography (vertical parallax only, no leftward drift)
      const heroProgressRatio = Math.max(0, Math.min(1, sy / Math.max(1, bioTop)));
      heroScrollRef.current = heroProgressRatio;
      // 0 while on Hero->Biography, then 0..1 across Biography -> Honors (gentle leftward drift)
      bodyScrollRef.current =
        sy <= bioTop ? 0 : Math.max(0, Math.min(1, (sy - bioTop) / Math.max(1, maxScroll - bioTop)));

      // Smooth reading veil: 0 on Hero (full poster Silk) -> 1 on all body reading sections
      if (readingVeilRef.current) {
        const raw = Math.max(0, Math.min(1, (heroProgressRatio - 0.06) / 0.72));
        const smooth = raw * raw * (3 - 2 * raw);
        readingVeilRef.current.style.opacity = smooth.toFixed(4);
      }

      const marker = sy + vh * 0.42;
      let current = '';
      for (const id of NAV_SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= marker) {
          current = id;
        }
      }
      setActiveSection(current);

      // Remember if the user is settled on a full-screen 100svh slide so tab switch / resize never drifts it
      if (!isAnimatingRef.current) {
        if (current === 'publications') {
          settledSlideRef.current = null;
        } else {
          for (const id of FULL_SLIDE_SECTIONS) {
            const el = document.getElementById(id);
            if (el) {
              const elTop = Math.round(el.getBoundingClientRect().top + sy);
              if (Math.abs(sy - elTop) < 32) {
                settledSlideRef.current = id;
                break;
              }
            }
          }
        }
      }
    };

    const keepSlideAligned = () => {
      if (isAnimatingRef.current || window.innerWidth < 768) return;
      const slideId = settledSlideRef.current;
      if (!slideId) return;
      const el = document.getElementById(slideId);
      if (!el) return;
      const targetTop = Math.round(el.getBoundingClientRect().top + window.scrollY);
      if (Math.abs(window.scrollY - targetTop) > 2) {
        window.scrollTo(0, targetTop);
      }
    };

    let restoreTimer: number | null = null;
    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        keepSlideAligned();
        requestAnimationFrame(keepSlideAligned);
        if (restoreTimer !== null) window.clearTimeout(restoreTimer);
        restoreTimer = window.setTimeout(keepSlideAligned, 80);
      }
    };

    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', keepSlideAligned, { passive: true });
    window.addEventListener('focus', onVisibilityOrFocus, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    return () => {
      if (restoreTimer !== null) window.clearTimeout(restoreTimer);
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', keepSlideAligned);
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    };
  }, [theme]);

  // Unified, zero-overshoot wheel controller:
  // - Always calls e.preventDefault() on desktop so Chromium's compositor never overshoots section edges
  // - Inside Publications: 1:1 direct wheel tracking strictly clamped to [pubTop, pubBottom - vh]
  //   so the last paper stays cleanly at the bottom and Experience NEVER peeks out prematurely
  // - At Publications top/bottom edge (or on any 100svh slide): silky full-screen page glide
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (window.innerWidth < 768) return;
      if (document.querySelector('[role="dialog"]')) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

      // Always take ownership on desktop so browser compositor inertia never overshoots a boundary
      e.preventDefault();

      const now = performance.now();
      const gs = gestureStateRef.current;
      const dt = now - gs.lastEventTime;
      const absDelta = Math.abs(e.deltaY);
      const dir = e.deltaY > 0 ? 1 : -1;

      if (isAnimatingRef.current) {
        gs.lastEventTime = now;
        gs.prevAbsDelta = absDelta;
        return;
      }

      // Release gesture lock once inertia stream pauses (>120ms) or a fresh stronger flick begins
      if (gs.locked) {
        const streamEnded = dt > 120;
        const freshStrongFlick =
          now > gs.lockUntil && absDelta > gs.prevAbsDelta + 12 && absDelta >= 18;
        if (streamEnded || freshStrongFlick) {
          gs.locked = false;
          gs.accum = 0;
        }
      }

      const scrollY = window.scrollY;
      const vh = window.innerHeight;
      const pubEl = document.getElementById('publications');

      if (pubEl) {
        const pubRect = pubEl.getBoundingClientRect();
        const pubTop = Math.round(pubRect.top + scrollY);
        const pubBottom = Math.round(pubRect.bottom + scrollY);
        const pubMaxScroll = Math.max(pubTop, pubBottom - vh);
        const insidePub = scrollY >= pubTop - 2 && scrollY <= pubMaxScroll + 2;

        if (insidePub) {
          const atTopEdge = scrollY <= pubTop + 1;
          const atBottomEdge = scrollY >= pubMaxScroll - 1;

          // If we just arrived at Publications or just hit its edge, absorb trailing inertia tail
          if (gs.locked) {
            gs.lastEventTime = now;
            gs.prevAbsDelta = absDelta;
            return;
          }

          // Strictly clamped 1:1 scrolling inside Publications
          if (dir === 1 && !atBottomEdge) {
            const nextY = Math.min(pubMaxScroll, scrollY + e.deltaY);
            window.scrollTo(0, nextY);
            if (nextY >= pubMaxScroll) {
              // Landed cleanly with the last paper at the bottom; absorb remaining swipe inertia
              gs.locked = true;
              gs.lockUntil = now + 220;
              gs.accum = 0;
            }
            gs.lastEventTime = now;
            gs.prevAbsDelta = absDelta;
            return;
          }

          if (dir === -1 && !atTopEdge) {
            const nextY = Math.max(pubTop, scrollY + e.deltaY);
            window.scrollTo(0, nextY);
            if (nextY <= pubTop) {
              // Landed cleanly at the top of Publications; absorb remaining swipe inertia
              gs.locked = true;
              gs.lockUntil = now + 220;
              gs.accum = 0;
            }
            gs.lastEventTime = now;
            gs.prevAbsDelta = absDelta;
            return;
          }

          // Already resting at top or bottom edge of Publications -> fresh swipe glides to Biography / Experience
          gs.lastEventTime = now;
          gs.prevAbsDelta = absDelta;
          if (Math.sign(gs.accum) !== dir) gs.accum = 0;
          gs.accum += e.deltaY;
          if (Math.abs(gs.accum) < 18) return;

          gs.locked = true;
          gs.lockUntil = now + 460;
          gs.accum = 0;
          scrollToSectionId(dir === 1 ? 'experience' : 'biography');
          return;
        }
      }

      // On any 100svh full-page slide (Hero, Biography, Experience, Education, Honors)
      gs.lastEventTime = now;
      gs.prevAbsDelta = absDelta;
      if (gs.locked) return;

      if (Math.sign(gs.accum) !== dir) {
        gs.accum = 0;
      }
      gs.accum += e.deltaY;
      if (Math.abs(gs.accum) < 18) return;

      const viewMid = scrollY + vh * 0.5;
      let currentIdx = 0;
      for (let i = 0; i < PAGE_SECTIONS.length; i++) {
        const el = document.getElementById(PAGE_SECTIONS[i]);
        if (el) {
          const elTop = Math.round(el.getBoundingClientRect().top + scrollY);
          if (elTop <= viewMid) {
            currentIdx = i;
          }
        }
      }

      const nextIdx = Math.max(0, Math.min(PAGE_SECTIONS.length - 1, currentIdx + dir));
      gs.accum = 0;
      if (nextIdx === currentIdx) return;

      gs.locked = true;
      gs.lockUntil = now + 460;
      const nextId = PAGE_SECTIONS[nextIdx];
      const enterPubFromBelow = nextId === 'publications' && dir === -1;
      scrollToSectionId(nextId, enterPubFromBelow);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, [scrollToSectionId]);

  const handleNavigate = useCallback(
    (sectionId: string) => {
      gestureStateRef.current.locked = true;
      gestureStateRef.current.lockUntil = performance.now() + 480;
      gestureStateRef.current.accum = 0;
      scrollToSectionId(sectionId);
    },
    [scrollToSectionId]
  );

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const isDark = theme === 'dark';

  return (
    <div
      id="top"
      className={`relative min-h-screen transition-colors ${
        isDark ? 'bg-[#060608] text-[#fafafa]' : 'bg-[#f7f8fc] text-[#0b0b0b]'
      }`}
    >
      {/* CONTINUOUS FULL-SITE WEBGL SMOKE BACKDROP (dithercn.dev/docs/backgrounds/smoke) */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <WebGLSmoke
          theme={theme}
          heroScrollRef={heroScrollRef}
          bodyScrollRef={bodyScrollRef}
          scale={1}
          height={0.82}
          wind={0.2}
          density={1}
          cell={3}
          speed={1}
          stillTime={12}
        />

        {/* Delicate left-side editorial legibility gradient */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 transition-opacity ${
            isDark
              ? 'bg-gradient-to-r from-[#060608]/58 via-[#060608]/20 to-transparent'
              : 'bg-gradient-to-r from-[#f7f8fc]/70 via-[#f7f8fc]/26 to-transparent'
          }`}
        />

        {/* Reading-zone clean mask: 0 on Hero -> soft veil over text while smoke plumes breathe softly along the bottom */}
        <div
          ref={readingVeilRef}
          aria-hidden="true"
          style={{
            background: isDark
              ? 'linear-gradient(to bottom, rgba(6,6,8,0.92) 0%, rgba(6,6,8,0.88) 68%, rgba(6,6,8,0.58) 100%)'
              : 'linear-gradient(to bottom, rgba(247,248,252,0.92) 0%, rgba(247,248,252,0.88) 68%, rgba(247,248,252,0.58) 100%)',
          }}
          className="absolute inset-0 opacity-0"
        />
      </div>

      {/* Subtle 1:1 scroll progress hairline at top of viewport */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 z-[60] h-[2px] origin-left bg-[var(--dither-ink)]/85 pointer-events-none"
      />

      {/* Minimal Floating Top Navbar */}
      <Navbar
        theme={theme}
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      {/* Main Content Layer above continuous Aurora */}
      <div className="relative z-10">
        {/* FULL-PAGE HERO COVER */}
        <div ref={heroWrapRef} className="relative min-h-[100svh] overflow-hidden">
          <motion.section
            style={{ scale: heroScale, opacity: heroOpacity }}
            className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden will-change-transform"
          >
            {/* Pure Left-Aligned Movie-Poster Typography + 3 Icon-Only Links */}
            <motion.div
              style={{ y: heroTitleY }}
              className="relative z-10 dcn-container py-20 will-change-transform"
            >
              <div className="max-w-5xl text-left">
                <h1 className="text-[clamp(5.25rem,14vw,12.5rem)] font-bold tracking-[-0.052em] leading-[0.86] select-none">
                  <span className="block">
                    <ScrambleText
                      trigger="mount"
                      mode="dither"
                      characters="ZuyaoYou"
                      duration={660}
                      stagger={62}
                      delay={80}
                      rate={20}
                      caret="running"
                    >
                      Zuyao
                    </ScrambleText>
                  </span>
                  <span className="block">
                    <ScrambleText
                      trigger="mount"
                      mode="dither"
                      characters="ZuyaoYou"
                      duration={660}
                      stagger={62}
                      delay={340}
                      rate={20}
                      caret="running"
                    >
                      You
                    </ScrambleText>
                  </span>
                </h1>

                {/* Affiliation line: ByteDance, TikTok */}
                <div
                  className={`mt-8 flex flex-wrap items-center text-lg sm:text-[1.4rem] font-medium tracking-[-0.02em] ${
                    isDark ? 'text-white/90' : 'text-black/85'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <span>ByteDance</span>
                    <ByteDanceLogo className="h-[18px] w-[18px]" />
                  </span>
                  <span
                    className={`font-light mr-2.5 ${isDark ? 'text-white/40' : 'text-black/35'}`}
                  >
                    ,
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span>TikTok</span>
                    <TikTokLogo className="h-[18px] w-[18px]" />
                  </span>
                </div>

                {/* Exactly 3 clickable icon-only links: Google Scholar, GitHub, Email */}
                <div className="mt-9 flex items-center gap-3">
                  <a
                    href={PROFILE.scholarUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Google Scholar"
                    aria-label="Google Scholar"
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 ${
                      isDark
                        ? 'border-white/18 bg-black/45 text-white/85 hover:border-[#859dff] hover:bg-[#859dff]/15 hover:text-white'
                        : 'border-black/15 bg-white/80 text-black/80 hover:border-[#2e48e9] hover:bg-[#2e48e9]/10 hover:text-[#2e48e9]'
                    }`}
                  >
                    <GoogleScholarIcon className="w-[19px] h-[19px]" />
                  </a>

                  <a
                    href={PROFILE.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="GitHub"
                    aria-label="GitHub"
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 ${
                      isDark
                        ? 'border-white/18 bg-black/45 text-white/85 hover:border-[#859dff] hover:bg-[#859dff]/15 hover:text-white'
                        : 'border-black/15 bg-white/80 text-black/80 hover:border-[#2e48e9] hover:bg-[#2e48e9]/10 hover:text-[#2e48e9]'
                    }`}
                  >
                    <Github className="w-[18px] h-[18px]" />
                  </a>

                  <a
                    href={`mailto:${PROFILE.email}`}
                    title={`Email (${PROFILE.email})`}
                    aria-label="Email"
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 ${
                      isDark
                        ? 'border-white/18 bg-black/45 text-white/85 hover:border-[#859dff] hover:bg-[#859dff]/15 hover:text-white'
                        : 'border-black/15 bg-white/80 text-black/80 hover:border-[#2e48e9] hover:bg-[#2e48e9]/10 hover:text-[#2e48e9]'
                    }`}
                  >
                    <Mail className="w-[18px] h-[18px]" />
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.section>
        </div>

        {/* FULL-PAGE SECTION 1 — Biography + Square Portrait */}
        <BiographySection />

        {/* NATURAL-FLOW SECTION 2 — Publications (Free-scrolling list with sticky title & right-side teasers) */}
        <PublicationsSection onNotify={notify} />

        {/* FULL-PAGE SECTIONS 3, 4, 5 — Experience, Education, and Honors + Footer */}
        <ExperienceAndHonors />
      </div>

      {/* Minimal Toast Notification for BibTeX Copy */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[110] flex items-center gap-2 rounded-full bg-[var(--card)] px-4 py-2 font-mono text-xs text-[var(--foreground)] shadow-2xl backdrop-blur-md"
        >
          <span className="h-2 w-2 rounded-full bg-[var(--dither-green)]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
