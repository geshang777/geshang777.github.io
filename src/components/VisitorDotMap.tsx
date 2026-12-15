import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, X } from 'lucide-react';
import { MAPMYVISITORS_CONFIG } from '../data/profile';
import { DotMap, type DotMapArc, type DotMapMarker, type LatLon } from './dither/DotMap';

const SHANGHAI: LatLon = [31.23, 121.47];
const GEO_CACHE_KEY = 'zuyao_visitor_geo_v1';

// Exact jVectorMap world_mill_en constants from mapmyvisitors.com/map.js
const JVM_W = 900.0;
const JVM_H = 440.70631074413296;
const JVM_X_MIN = -20004297.151525836;
const JVM_X_MAX = 20026572.39474939;
const JVM_Y_MIN = -12671671.123330014;
const JVM_Y_MAX = 6930392.02513512;
const JVM_R = 6381372.0;
const JVM_CENTRAL_MERIDIAN = 11.5;

function invertWorldMill(cx: number, cy: number, svgW: number, svgH: number): LatLon | null {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || svgW <= 0 || svgH <= 0) return null;
  const scale = Math.min(svgW / JVM_W, svgH / JVM_H);
  const offsetX = (svgW - JVM_W * scale) / 2;
  const offsetY = (svgH - JVM_H * scale) / 2;
  const mx = (cx - offsetX) / scale;
  const my = (cy - offsetY) / scale;

  const px = JVM_X_MIN + (mx / JVM_W) * (JVM_X_MAX - JVM_X_MIN);
  const py = JVM_Y_MIN + (my / JVM_H) * (JVM_Y_MAX - JVM_Y_MIN);

  let lon = (px / JVM_R) * (180 / Math.PI) + JVM_CENTRAL_MERIDIAN;
  if (lon > 180) lon -= 360;
  if (lon < -180) lon += 360;

  const latRad = 2.5 * Math.atan(Math.exp((-0.8 * py) / JVM_R)) - (5 * Math.PI) / 8;
  const lat = latRad * (180 / Math.PI);

  if (lat < -60 || lat > 82 || lon < -180 || lon > 180) return null;
  return [lat, lon];
}

interface VisitorGeo {
  lat: number;
  lon: number;
  city?: string;
  country?: string;
}

/**
 * Displays the authentic dithercn.dev DotMap in the lower-right of Honors,
 * powered by MapMyVisitors: mounts the official tracking script offscreen (300x160),
 * records every real visit, extracts live pageviews and historical visitor dots into DotMap.
 */
export const VisitorDotMap: React.FC = () => {
  const trackerHostRef = useRef<HTMLDivElement | null>(null);
  const [visitorGeo, setVisitorGeo] = useState<VisitorGeo | null>(null);
  const [mapPoints, setMapPoints] = useState<LatLon[]>([]);
  const [statsLink, setStatsLink] = useState<string>(MAPMYVISITORS_CONFIG.statsUrl);
  const [visitText, setVisitText] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  // 1. Mount official MapMyVisitors tracking script cleanly offscreen at 300x160
  useEffect(() => {
    const siteId = MAPMYVISITORS_CONFIG.siteId.trim();
    const host = trackerHostRef.current;
    if (!siteId || !host) return;

    // Clean any prior widget/script so MapMyVisitors' $('#mapmyvisitors').length === 1 check passes
    document.getElementById('mapmyvisitors-widget')?.remove();
    host.innerHTML = '';

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.id = 'mapmyvisitors';
    script.async = true;
    script.src = `https://mapmyvisitors.com/map.js?d=${encodeURIComponent(siteId)}&cl=ffffff&w=a`;
    host.appendChild(script);

    const inspectTrackerDom = () => {
      const widget =
        host.querySelector<HTMLAnchorElement>('#mapmyvisitors-widget') ??
        document.querySelector<HTMLAnchorElement>('#mapmyvisitors-widget');

      if (widget?.href && widget.href.includes('mapmyvisitors.com/web/')) {
        setStatsLink(widget.href.replace(/^http:\/\//i, 'https://'));
      }

      const visitorsEl = (widget ?? host).querySelector('.mapmyvisitors-visitors');
      const rawVisitors = visitorsEl?.textContent?.trim() ?? '';
      if (rawVisitors && /\d/.test(rawVisitors)) {
        setVisitText(rawVisitors);
      }

      // Extract real historical visitor markers rendered by MapMyVisitors' jVectorMap SVG
      const svg = (widget ?? host).querySelector<SVGSVGElement>('.mapmyvisitors-map svg');
      if (svg) {
        const svgW =
          Number.parseFloat(svg.getAttribute('width') || '') ||
          svg.getBoundingClientRect().width ||
          300;
        const svgH =
          Number.parseFloat(svg.getAttribute('height') || '') ||
          svg.getBoundingClientRect().height ||
          svgW / 2.04;

        const circles = svg.querySelectorAll<SVGCircleElement>('circle.jvectormap-marker');
        if (circles.length > 0) {
          const coords: LatLon[] = [];
          circles.forEach((circle) => {
            const cx = Number.parseFloat(circle.getAttribute('cx') || '');
            const cy = Number.parseFloat(circle.getAttribute('cy') || '');
            const pt = invertWorldMill(cx, cy, svgW, svgH);
            if (pt) {
              // Deduplicate points very close to each other for crisp dither halos
              const tooClose = coords.some(
                (prev) => Math.hypot(prev[0] - pt[0], prev[1] - pt[1]) < 3.0
              );
              if (!tooClose) coords.push(pt);
            }
          });
          if (coords.length > 0) {
            setMapPoints(coords.slice(0, 28));
          }
        }
      }
    };

    const observer = new MutationObserver(inspectTrackerDom);
    observer.observe(host, { childList: true, subtree: true, attributes: true, characterData: true });
    const t1 = window.setTimeout(inspectTrackerDom, 1600);
    const t2 = window.setTimeout(inspectTrackerDom, 3600);
    const t3 = window.setTimeout(inspectTrackerDom, 6500);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      observer.disconnect();
      document.getElementById('mapmyvisitors-widget')?.remove();
      host.innerHTML = '';
    };
  }, []);

  // 2. Lightweight current-visitor geo lookup so the current visitor also lights up live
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

  const markers = useMemo<DotMapMarker[]>(() => {
    const list: DotMapMarker[] = [
      {
        at: SHANGHAI,
        color: 'var(--dither-ink)',
      },
    ];

    // Add real visitor locations synced from MapMyVisitors
    for (const pt of mapPoints) {
      const nearExisting = list.some(
        (m) => Math.hypot(m.at[0] - pt[0], m.at[1] - pt[1]) < 3.0
      );
      if (!nearExisting) {
        list.push({
          at: pt,
          color: 'var(--dither-ink)',
        });
      }
    }

    // Highlight current live visitor if distinct from Shanghai
    if (visitorGeo) {
      const farFromHome = Math.hypot(visitorGeo.lat - SHANGHAI[0], visitorGeo.lon - SHANGHAI[1]) > 2.2;
      if (farFromHome) {
        const idx = list.findIndex(
          (m) => Math.hypot(m.at[0] - visitorGeo.lat, m.at[1] - visitorGeo.lon) < 3.0
        );
        if (idx >= 1) {
          list[idx] = { at: [visitorGeo.lat, visitorGeo.lon], color: 'var(--dither-green)' };
        } else {
          list.push({ at: [visitorGeo.lat, visitorGeo.lon], color: 'var(--dither-green)' });
        }
      }
    }

    return list;
  }, [mapPoints, visitorGeo]);

  const arcs = useMemo<DotMapArc[]>(() => {
    // Draw tasteful animated arcs from up to 4 visitor locations to Shanghai
    const targets = markers.slice(1, 5);
    return targets.map((m) => ({
      from: m.at,
      to: SHANGHAI,
      color: m.color ?? 'var(--dither-ink)',
    }));
  }, [markers]);

  const targetHref = statsLink || 'https://mapmyvisitors.com/web/1ca1f';

  return (
    <div className="w-[152px] sm:w-[164px] shrink-0">
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        aria-label={visitText ? `Open visitor map (${visitText})` : 'Open visitor map'}
        title="View visitor map"
        className="group block w-full rounded-[12px] p-1.5 -m-1.5 transition-colors duration-200 hover:bg-[var(--foreground)]/[0.04] cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dither-ink)]"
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
        {visitText && (
          <div className="mt-1.5 text-right font-mono text-[10px] leading-none tabular-nums text-[var(--muted-foreground)]/80 group-hover:text-[var(--dither-ink)] transition-colors">
            {visitText}
          </div>
        )}
      </button>

      {/* In-page full-size DotMap lightbox portaled to body so it sits cleanly above Navbar */}
      {modalOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Visitor world map"
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 sm:p-8 backdrop-blur-sm cursor-zoom-out"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl rounded-[20px] border border-[var(--border-strong)] bg-[var(--background)]/96 p-5 sm:p-7 shadow-2xl cursor-default"
            >
              <div className="flex items-center justify-between gap-4 pb-5">
                <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
                  <span className="h-2 w-2 rounded-full bg-[var(--dither-ink)]" />
                  <span className="font-semibold text-[var(--foreground)]">Visitor Map</span>
                  {visitText && (
                    <>
                      <span className="text-[var(--muted-foreground)]/40">·</span>
                      <span className="tabular-nums text-[var(--muted-foreground)]">{visitText}</span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={targetHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-7 items-center gap-1 rounded-full border border-[var(--pill-border)] bg-[var(--pill-bg)] px-2.5 font-mono text-[11px] text-[var(--muted-foreground)] hover:border-[var(--dither-ink)]/55 hover:text-[var(--dither-ink)] transition-colors"
                  >
                    <span>MapMyVisitors</span>
                    <ExternalLink className="h-3 w-3 opacity-70" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    aria-label="Close visitor map"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="py-2">
                <DotMap
                  markers={markers}
                  arcs={arcs}
                  columns={156}
                  shape="square"
                  halo={15}
                  color="var(--dither-grey)"
                  accent="var(--dither-ink)"
                  title="Visitor world map"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--muted-foreground)]/75">
                <span>
                  {visitorGeo?.city || visitorGeo?.country
                    ? `Current visit: ${[visitorGeo.city, visitorGeo.country].filter(Boolean).join(', ')}`
                    : 'Home node: Shanghai, China'}
                </span>
                <span className="tabular-nums">
                  {markers.length} active {markers.length === 1 ? 'region' : 'regions'}
                </span>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Offscreen 300x160 MapMyVisitors mount isolated from focus & layout anchoring */}
      <div
        ref={trackerHostRef}
        aria-hidden="true"
        tabIndex={-1}
        style={{ contain: 'strict' }}
        className="pointer-events-none fixed -left-[9999px] top-0 h-[160px] w-[300px] overflow-hidden opacity-0"
      />
    </div>
  );
};
