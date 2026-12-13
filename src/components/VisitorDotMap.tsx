import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { CLUSTRMAPS_CONFIG } from '../data/profile';
import { DotMap, type DotMapArc, type DotMapMarker, type LatLon } from './dither/DotMap';

const SHANGHAI: LatLon = [31.23, 121.47];
const GEO_CACHE_KEY = 'zuyao_visitor_geo_v1';

interface VisitorGeo {
  lat: number;
  lon: number;
  city?: string;
  country?: string;
}

/**
 * Displays the authentic dithercn.dev DotMap in the lower-right of Honors,
 * wired to ClustrMaps for real visitor counting and analytics + live current-visitor pin.
 */
export const VisitorDotMap: React.FC = () => {
  const clustrHostRef = useRef<HTMLDivElement | null>(null);
  const [visitorGeo, setVisitorGeo] = useState<VisitorGeo | null>(null);
  const [clustrLink, setClustrLink] = useState<string>(CLUSTRMAPS_CONFIG.statsUrl);
  const [clustrViews, setClustrViews] = useState<string | null>(null);

  // 1. Mount official ClustrMaps tracking script headlessly when siteId is configured
  useEffect(() => {
    const siteId = CLUSTRMAPS_CONFIG.siteId.trim();
    const host = clustrHostRef.current;
    if (!siteId || !host) return;

    host.innerHTML = '';
    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.id = 'clustrmaps';
    script.async = true;
    script.src = `https://clustrmaps.com/map_v2.js?d=${encodeURIComponent(siteId)}&cl=859dff&w=a&t=tt`;
    host.appendChild(script);

    const inspectClustrDom = () => {
      const anchor = host.querySelector<HTMLAnchorElement>('a[href*="clustrmaps.com/site/"]');
      if (anchor?.href) {
        setClustrLink(anchor.href);
      }
      const text = host.textContent?.trim() ?? '';
      const match = text.match(/([\d,]+)\s*(?:pageviews?|visits?)/i);
      if (match?.[1]) {
        setClustrViews(match[1]);
      }
    };

    const observer = new MutationObserver(inspectClustrDom);
    observer.observe(host, { childList: true, subtree: true, characterData: true });
    const timer = window.setTimeout(inspectClustrDom, 2500);

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      host.innerHTML = '';
    };
  }, []);

  // 2. Lightweight, zero-key visitor geolocation so the DotMap shows the live visitor node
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

  const isVisitorDistinct = useMemo(() => {
    if (!visitorGeo) return false;
    return Math.hypot(visitorGeo.lat - SHANGHAI[0], visitorGeo.lon - SHANGHAI[1]) > 2.0;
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

  const isConfigured = CLUSTRMAPS_CONFIG.siteId.trim().length > 0;
  const targetHref = clustrLink || (isConfigured ? 'https://clustrmaps.com/' : 'https://clustrmaps.com/add');
  const visitorLabel = visitorGeo?.city || visitorGeo?.country;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[var(--dither-ink)]"
          />
          <span>Visitors</span>
          {clustrViews && (
            <span className="tabular-nums text-[var(--foreground)]">· {clustrViews}</span>
          )}
        </div>

        <a
          href={targetHref}
          target="_blank"
          rel="noopener noreferrer"
          title={
            isConfigured
              ? 'View full ClustrMaps visitor statistics'
              : 'Connect ClustrMaps site token'
          }
          className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[var(--muted-foreground)]/80 hover:text-[var(--dither-ink)] transition-colors"
        >
          <span>{visitorLabel ? `${visitorLabel} · ClustrMaps` : 'ClustrMaps'}</span>
          <ExternalLink className="h-2.5 w-2.5 opacity-70" />
        </a>
      </div>

      <a
        href={targetHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open ClustrMaps visitor map"
        className="block rounded-[16px] p-2.5 -m-2.5 transition-colors duration-200 hover:bg-[var(--foreground)]/[0.035]"
      >
        <DotMap
          markers={markers}
          arcs={arcs}
          columns={128}
          shape="square"
          halo={16}
          color="var(--dither-grey)"
          accent="var(--dither-ink)"
          title="ClustrMaps visitor dot map"
        />
      </a>

      {/* Headless ClustrMaps script mount (records visits cleanly without visual widget clutter) */}
      <div
        ref={clustrHostRef}
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0 h-px w-px overflow-hidden opacity-0"
      />
    </div>
  );
};
