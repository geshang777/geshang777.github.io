import { useCallback, useEffect, useRef, useState } from 'react';
import { PROFILE, PUBLICATIONS } from '../data/profile';

const CACHE_KEY = 'zuyao_live_citations_v2';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

interface CitationCache {
  updatedAt: number;
  counts: Record<string, number>;
  source: string;
}

export interface LiveCitationsState {
  counts: Record<string, number>;
  status: 'idle' | 'syncing' | 'live' | 'cached';
  updatedAt: number | null;
  source: string;
  refresh: () => void;
}

function initialCounts(): Record<string, number> {
  const map: Record<string, number> = {};
  for (const pub of PUBLICATIONS) {
    map[pub.id] = pub.baseCitations;
  }
  return map;
}

async function fetchFromOpenAlex(): Promise<Record<string, number>> {
  const doiList = PUBLICATIONS.map((p) => `https://doi.org/10.48550/arXiv.${p.arxivId}`).join('|');
  const url =
    `https://api.openalex.org/works?filter=doi:${encodeURIComponent(doiList)}` +
    `&select=doi,cited_by_count&per-page=25&mailto=${encodeURIComponent(PROFILE.email)}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`OpenAlex ${res.status}`);
  const json = await res.json();
  const out: Record<string, number> = {};
  for (const work of json?.results ?? []) {
    const doi = String(work?.doi ?? '').toLowerCase();
    const count = Number(work?.cited_by_count ?? 0);
    for (const pub of PUBLICATIONS) {
      if (doi.includes(pub.arxivId.toLowerCase())) {
        out[pub.id] = Math.max(out[pub.id] ?? 0, count);
      }
    }
  }
  return out;
}

async function fetchFromSemanticScholar(): Promise<Record<string, number>> {
  const res = await fetch(
    'https://api.semanticscholar.org/graph/v1/paper/batch?fields=citationCount,externalIds',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ids: PUBLICATIONS.map((p) => `ARXIV:${p.arxivId}`),
      }),
    }
  );
  if (!res.ok) throw new Error(`SemanticScholar ${res.status}`);
  const list = await res.json();
  const out: Record<string, number> = {};
  if (Array.isArray(list)) {
    list.forEach((item, idx) => {
      const pub = PUBLICATIONS[idx];
      if (pub && item && typeof item.citationCount === 'number') {
        out[pub.id] = item.citationCount;
      }
    });
  }
  return out;
}

/**
 * Live citation tracker:
 * Queries OpenAlex & Semantic Scholar batch endpoints in real time,
 * merges monotonically so a rate-limited refresh never erases known citations,
 * and caches in localStorage.
 */
export function useLiveCitations(): LiveCitationsState {
  const [counts, setCounts] = useState<Record<string, number>>(initialCounts);
  const countsRef = useRef<Record<string, number>>(counts);
  countsRef.current = counts;

  const [status, setStatus] = useState<'idle' | 'syncing' | 'live' | 'cached'>('idle');
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [source, setSource] = useState<string>('Scholar');

  const sync = useCallback(async (force = false) => {
    if (!force && typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(CACHE_KEY);
        if (raw) {
          const parsed: CitationCache = JSON.parse(raw);
          if (Date.now() - parsed.updatedAt < CACHE_TTL_MS && parsed.counts) {
            setCounts((prev) => {
              const merged = { ...prev };
              for (const pub of PUBLICATIONS) {
                merged[pub.id] = Math.max(
                  prev[pub.id] ?? 0,
                  pub.baseCitations,
                  parsed.counts[pub.id] ?? 0
                );
              }
              return merged;
            });
            setUpdatedAt(parsed.updatedAt);
            setSource(parsed.source || 'OpenAlex / S2');
            setStatus('live');
            return;
          }
        }
      } catch {
        // Ignore storage errors
      }
    }

    setStatus('syncing');
    const [oaResult, s2Result] = await Promise.allSettled([
      fetchFromOpenAlex(),
      fetchFromSemanticScholar(),
    ]);

    // Preserve previous highest counts monotonically so manual refresh never drops a count
    const merged: Record<string, number> = {};
    for (const pub of PUBLICATIONS) {
      merged[pub.id] = Math.max(countsRef.current[pub.id] ?? 0, pub.baseCitations);
    }

    const sourcesUsed: string[] = [];

    if (oaResult.status === 'fulfilled' && Object.keys(oaResult.value).length > 0) {
      sourcesUsed.push('OpenAlex');
      for (const [id, c] of Object.entries(oaResult.value)) {
        merged[id] = Math.max(merged[id] ?? 0, c);
      }
    }

    if (s2Result.status === 'fulfilled' && Object.keys(s2Result.value).length > 0) {
      sourcesUsed.push('Semantic Scholar');
      for (const [id, c] of Object.entries(s2Result.value)) {
        merged[id] = Math.max(merged[id] ?? 0, c);
      }
    }

    setCounts(merged);
    if (sourcesUsed.length > 0) {
      const now = Date.now();
      const srcLabel = sourcesUsed.join(' + ');
      setUpdatedAt(now);
      setSource(srcLabel);
      setStatus('live');
      try {
        window.localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({ updatedAt: now, counts: merged, source: srcLabel })
        );
      } catch {
        // Ignore storage errors
      }
    } else {
      setStatus('cached');
    }
  }, []);

  useEffect(() => {
    void sync(false);
  }, [sync]);

  return {
    counts,
    status,
    updatedAt,
    source,
    refresh: () => void sync(true),
  };
}
