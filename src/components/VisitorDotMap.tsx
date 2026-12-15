import React, { useEffect, useMemo, useRef, useState } from 'react';
import { VISITOR_COUNTER_CONFIG } from '../data/profile';
import { DotMap, type DotMapArc, type DotMapMarker, type LatLon } from './dither/DotMap';

const SHANGHAI: LatLon = [31.23, 121.47];
const GEO_CACHE_KEY = 'zuyao_visitor_geo_v1';
const STATS_CACHE_KEY = 'zuyao_vercount_stats_v1';
const SESSION_LOGGED_KEY = 'zuyao_vercount_session_v1';
const UV_COOKIE_NAME = 'vercount_uv_geshang777_github_io';

interface VisitorGeo {
  lat: number;
  lon: number;
  city?: string;
  country?: string;
}

interface VisitorStats {
  pv: number;
  uv: number;
}

function hasUvCookie(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie.split('; ').some((entry) => entry === `${UV_COOKIE_NAME}=1`);
}

function markUvCookie(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${UV_COOKIE_NAME}=1; path=/; max-age=31536000; samesite=lax`;
}

function readCachedStats(): VisitorStats | null {
  try {
    const raw = localStorage.getItem(STATS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<VisitorStats>;
    if (typeof parsed.pv === 'number' && Number.isFinite(parsed.pv)) {
      return {
        pv: Math.max(0, Math.round(parsed.pv)),
        uv: typeof parsed.uv === 'number' && Number.isFinite(parsed.uv) ? Math.max(0, Math.round(parsed.uv)) : 0,
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeCachedStats(stats: VisitorStats): void {
  try {
    localStorage.setItem(STATS_CACHE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

/**
 * Compact dithercn.dev DotMap centered in the Honors footer,
 * backed by Vercount (Busuanzi v2 global edge API) for fast, reliable PV/UV counting
 * in both China and overseas, with a clean in-page stats popover on click.
 */
export const VisitorDotMap: React.FC = () => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [stats, setStats] = useState<VisitorStats | null>(() => readCachedStats());
  const [visitorGeo, setVisitorGeo] = useState<VisitorGeo | null>(null);
  const [open, setOpen] = useState(false);

  // 1. Fetch & record real PV/UV via Vercount (Busuanzi v2 edge API)
  useEffect(() => {
    let cancelled = false;
    const isLocalPreview =
      typeof window !== 'undefined' &&
      (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost');

    // Avoid inflating live stats on repeated local preview refreshes in the same session
    try {
      if (isLocalPreview && sessionStorage.getItem(SESSION_LOGGED_KEY)) {
        const cached = readCachedStats();
        if (cached) {
          setStats(cached);
          return;
        }
      }
    } catch {
      // ignore
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 6000);
    const isNewUv = !hasUvCookie();
    if (isNewUv) markUvCookie();

    fetch('https://events.vercount.one/api/v2/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: VISITOR_COUNTER_CONFIG.siteUrl,
        isNewUv,
      }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json) return;
        const payload = json.data ?? json;
        const pv = Number(payload.site_pv ?? payload.page_pv ?? 0);
        const uv = Number(payload.site_uv ?? 0);
        if (Number.isFinite(pv) && pv > 0) {
          const next: VisitorStats = {
            pv: Math.round(pv),
            uv: Number.isFinite(uv) && uv > 0 ? Math.round(uv) : Math.max(1, Math.round(pv)),
          };
          setStats(next);
          writeCachedStats(next);
          try {
            sessionStorage.setItem(SESSION_LOGGED_KEY, '1');
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {
        // Keep cached stats silently if network is unavailable
      })
      .finally(() => {
        window.clearTimeout(timer);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, []);

  // 2. Lightweight current-visitor geo lookup so the DotMap shows the live visitor node
  useEffect(() => {
    let cancelled = false;
    try {
      const cached = sessionStorage.getItem(GEO_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as VisitorGeo;
        if (Number.isFinite(parsed.lat) && Number.isFinite(parsed.lon)) {
          setVisitorGeo(parsed);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }

    fetch('https://get.geojs.io/v1/ip/geo.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const lat = Number.parseFloat(String(data.latitude));
        const lon = Number.parseFloat(String(data.longitude));
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
        const geo: VisitorGeo = {
          lat,
          lon,
          city: typeof data.city === 'string' && data.city ? data.city : undefined,
          country: typeof data.country === 'string' && data.country ? data.country : undefined,
        };
        setVisitorGeo(geo);
        try {
          sessionStorage.setItem(GEO_CACHE_KEY, JSON.stringify(geo));
        } catch {
          // ignore
        }
      })
      .catch(() => {
        // fail silently when offline
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Close in-page stats popover on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const isVisitorDistinct = useMemo(() => {
    if (!visitorGeo) return false;
    return Math.hypot(visitorGeo.lat - SHANGHAI[0], visitorGeo.lon - SHANGHAI[1]) > 2.2;
  }, [visitorGeo]);

  const markers = useMemo<DotMapMarker[]>(() => {
    const list: DotMapMarker[] = [
      {
        at: SHANGHAI,
        color: 'var(--dither-ink)',
      },
    ];
    if (visitorGeo && isVisitorDistinct) {
      list.push({
        at: [visitorGeo.lat, visitorGeo.lon],
        color: 'var(--dither-green)',
      });
    }
    return list;
  }, [visitorGeo, isVisitorDistinct]);

  const arcs = useMemo<DotMapArc[]>(() => {
    if (!visitorGeo || !isVisitorDistinct) return [];
    return [
      {
        from: [visitorGeo.lat, visitorGeo.lon],
        to: SHANGHAI,
        color: 'var(--dither-ink)',
      },
    ];
  }, [visitorGeo, isVisitorDistinct]);

  const pageviewsLabel =
    stats && stats.pv > 0
      ? `${stats.pv.toLocaleString()} ${stats.pv === 1 ? 'Pageview' : 'Pageviews'}`
      : null;

  const locationLabel = [visitorGeo?.city, visitorGeo?.country].filter(Boolean).join(', ');

  return (
    <div ref={wrapRef} className="relative w-[152px] sm:w-[164px] shrink-0">
      {/* Crisp in-page visitor stats popover (zero broken external redirects) */}
      {open && (
        <div
          role="status"
          className="absolute bottom-[calc(100%+10px)] left-1/2 z-30 w-52 -translate-x-1/2 rounded-[14px] border border-[var(--border-strong)] bg-[var(--background)]/94 p-3 shadow-[0_14px_36px_rgba(0,0,0,0.32)] backdrop-blur-md"
        >
          <div className="space-y-1.5 font-mono text-[11px]">
            <div className="flex items-center justify-between text-[var(--muted-foreground)]">
              <span>Pageviews</span>
              <span className="font-medium tabular-nums text-[var(--foreground)]">
                {stats ? stats.pv.toLocaleString() : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between text-[var(--muted-foreground)]">
              <span>Visitors</span>
              <span className="font-medium tabular-nums text-[var(--foreground)]">
                {stats ? stats.uv.toLocaleString() : '—'}
              </span>
            </div>
            {locationLabel && (
              <div className="flex items-center justify-between gap-2 pt-1 text-[10px] text-[var(--muted-foreground)]/85">
                <span className="shrink-0">Location</span>
                <span className="truncate text-right text-[var(--dither-ink)]">
                  {locationLabel}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={pageviewsLabel ? `Visitor map: ${pageviewsLabel}` : 'View visitor statistics'}
        title="Click to view visitor stats"
        className="group block w-full rounded-[12px] p-1.5 -m-1.5 text-left transition-colors duration-200 hover:bg-[var(--foreground)]/[0.035] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dither-ink)]"
      >
        <DotMap
          markers={markers}
          arcs={arcs}
          columns={92}
          shape="square"
          halo={18}
          color="var(--dither-grey)"
          accent="var(--dither-ink)"
          title="Visitor dot map"
        />
        {pageviewsLabel && (
          <div className="mt-1.5 text-right font-mono text-[10px] leading-none tabular-nums text-[var(--muted-foreground)]/80 group-hover:text-[var(--dither-ink)] transition-colors">
            {pageviewsLabel}
          </div>
        )}
      </button>
    </div>
  );
};
