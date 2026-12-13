import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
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
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[var(--dither-ink)]"
          />
          <span>Visitors</span>
          {visitText && (
            <span className="normal-case tracking-normal tabular-nums text-[var(--foreground)]">
              · {visitText}
            </span>
          )}
        </div>

        <a
          href={targetHref}
          target="_blank"
          rel="noopener noreferrer"
          title="View full MapMyVisitors statistics"
          className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[var(--muted-foreground)]/80 hover:text-[var(--dither-ink)] transition-colors"
        >
          <span>MapMyVisitors</span>
          <ExternalLink className="h-2.5 w-2.5 opacity-70" />
        </a>
      </div>

      <a
        href={targetHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open MapMyVisitors visitor statistics"
        className="block rounded-[16px] p-2.5 -m-2.5 transition-colors duration-200 hover:bg-[var(--foreground)]/[0.035]"
      >
        <DotMap
          markers={markers}
          arcs={arcs}
          columns={128}
          shape="square"
          halo={15}
          color="var(--dither-grey)"
          accent="var(--dither-ink)"
          title="MapMyVisitors visitor dot map"
        />
      </a>

      {/* Offscreen 300x160 MapMyVisitors mount so map.js computes full layout & populates real visitor dots/counts */}
      <div
        ref={trackerHostRef}
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0 h-[160px] w-[300px] overflow-hidden opacity-0"
      />
    </div>
  );
};
