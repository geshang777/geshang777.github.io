import React, { useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Check, Code2, Copy, ExternalLink, FileText, Globe, Quote, RefreshCw, X } from 'lucide-react';
import { PUBLICATIONS, Publication } from '../data/profile';
import { useLiveCitations } from '../lib/citations';
import { VenueLogo } from './BrandLogos';

interface PublicationsSectionProps {
  onNotify: (msg: string) => void;
}

export const PublicationsSection: React.FC<PublicationsSectionProps> = ({ onNotify }) => {
  const [openBib, setOpenBib] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewPub, setPreviewPub] = useState<Publication | null>(null);
  const { counts, status, refresh } = useLiveCitations();

  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const sectionOpacity = useTransform(scrollYProgress, [0.02, 0.14, 0.86, 0.98], [0.22, 1, 1, 0.22]);

  const conferencePubs = PUBLICATIONS.filter((p) => !p.preprint);
  const preprintPubs = PUBLICATIONS.filter((p) => p.preprint);

  const handleCopyBib = async (pub: Publication) => {
    try {
      await navigator.clipboard.writeText(pub.bibtex);
      setCopiedId(pub.id);
      onNotify(`Copied BibTeX for ${pub.shortName}`);
      setTimeout(() => setCopiedId((prev) => (prev === pub.id ? null : prev)), 1800);
    } catch {
      onNotify('Copy failed — please copy manually');
    }
  };

  const renderPaper = (pub: Publication) => {
    const isBibOpen = openBib === pub.id;
    const isCopied = copiedId === pub.id;
    const cites = counts[pub.id] ?? pub.baseCitations;

    return (
      <article
        key={pub.id}
        id={`pub-${pub.id}`}
        className="rounded-[20px] p-5 sm:p-6 -mx-5 sm:-mx-6 transition-colors duration-200 hover:bg-[var(--foreground)]/[0.035]"
      >
        <div className="flex flex-col md:flex-row items-start justify-between gap-6 lg:gap-8">
          {/* Left: Conference Logo, Venue, Live Cites, Title, Authors, Actions */}
          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
              <VenueLogo venue={pub.venueKey} />
              <span className="font-semibold text-[var(--foreground)]">
                {pub.venueShort}
              </span>
              {cites > 0 && (
                <>
                  <span className="text-[var(--muted-foreground)]/40">·</span>
                  <span className="text-[var(--muted-foreground)] tabular-nums">
                    {cites} cites
                  </span>
                </>
              )}
            </div>

            <h3 className="text-[1.18rem] sm:text-[1.28rem] font-semibold tracking-[-0.02em] leading-snug text-[var(--foreground)]">
              {pub.title}
            </h3>

            <p className="text-[14px] leading-relaxed text-[var(--muted-foreground)]">
              {pub.authors.map((a, idx) => (
                <React.Fragment key={a.name}>
                  <span
                    className={
                      a.highlight
                        ? 'font-semibold text-[var(--foreground)] underline decoration-[var(--dither-ink)]/55 underline-offset-4'
                        : undefined
                    }
                  >
                    {a.name}
                    {a.equal ? '*' : ''}
                  </span>
                  {idx < pub.authors.length - 1 ? ', ' : '.'}
                </React.Fragment>
              ))}
            </p>

            {/* Action links */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {pub.links.project && (
                <a
                  href={pub.links.project}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[var(--pill-border)] bg-[var(--pill-bg)] px-3 text-xs font-medium text-[var(--pill-text)] shadow-[0_1px_2px_rgba(0,0,0,0.06)] hover:border-[var(--dither-ink)]/55 hover:bg-[var(--pill-bg-hover)] hover:text-[var(--dither-ink)] transition-colors"
                >
                  <Globe className="w-3 h-3" />
                  <span>Project</span>
                  <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                </a>
              )}
              {pub.links.pdf && (
                <a
                  href={pub.links.pdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[var(--pill-border)] bg-[var(--pill-bg)] px-3 text-xs font-medium text-[var(--pill-text)] shadow-[0_1px_2px_rgba(0,0,0,0.06)] hover:border-[var(--dither-ink)]/55 hover:bg-[var(--pill-bg-hover)] hover:text-[var(--dither-ink)] transition-colors"
                >
                  <FileText className="w-3 h-3" />
                  <span>Paper</span>
                </a>
              )}
              {pub.links.code && (
                <a
                  href={pub.links.code}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[var(--pill-border)] bg-[var(--pill-bg)] px-3 text-xs font-medium text-[var(--pill-text)] shadow-[0_1px_2px_rgba(0,0,0,0.06)] hover:border-[var(--dither-ink)]/55 hover:bg-[var(--pill-bg-hover)] hover:text-[var(--dither-ink)] transition-colors"
                >
                  <Code2 className="w-3 h-3" />
                  <span>Code</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setOpenBib(isBibOpen ? null : pub.id)}
                className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-xs font-mono shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-colors cursor-pointer ${
                  isBibOpen
                    ? 'border-[var(--dither-ink)]/55 bg-[var(--dither-ink)]/14 text-[var(--dither-ink)]'
                    : 'border-[var(--pill-border)] bg-[var(--pill-bg)] text-[var(--pill-text)]/85 hover:border-[var(--dither-ink)]/55 hover:bg-[var(--pill-bg-hover)] hover:text-[var(--dither-ink)]'
                }`}
              >
                <Quote className="w-3 h-3" />
                <span>BibTeX</span>
              </button>
            </div>
          </div>

          {/* Right: Crisp Framed Paper Teaser Figure */}
          <button
            type="button"
            onClick={() => setPreviewPub(pub)}
            title={`View ${pub.shortName} teaser figure`}
            className="group relative w-full md:w-[255px] lg:w-[280px] aspect-[16/10] shrink-0 overflow-hidden rounded-[14px] bg-white p-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.14)] transition-all duration-200 hover:shadow-[0_14px_38px_rgba(0,0,0,0.25)] hover:-translate-y-0.5 cursor-zoom-in"
          >
            <img
              src={pub.teaser}
              alt={`${pub.shortName} teaser figure`}
              loading="lazy"
              className="h-full w-full rounded-[9px] object-contain transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </button>
        </div>

        {/* Expandable BibTeX Drawer (no filename header) */}
        {isBibOpen && (
          <div className="relative mt-5 rounded-2xl bg-[var(--card)] p-4 pr-24">
            <button
              type="button"
              onClick={() => handleCopyBib(pub)}
              className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-full bg-[var(--background)] px-2.5 py-1 font-mono text-[11px] text-[var(--foreground)] hover:text-[var(--dither-ink)] transition-colors cursor-pointer"
            >
              {isCopied ? (
                <>
                  <Check className="w-3 h-3 text-[var(--dither-green)]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <pre className="overflow-x-auto font-mono text-[12px] leading-relaxed text-[var(--muted-foreground)]">
              {pub.bibtex}
            </pre>
          </div>
        )}
      </article>
    );
  };

  return (
    <section
      id="publications"
      ref={sectionRef}
      className="pt-24 pb-14 sm:pt-28 sm:pb-16"
    >
      <motion.div style={{ opacity: sectionOpacity }} className="dcn-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left sticky section heading + refresh icon button right beside "Publications" */}
          <div className="lg:col-span-3 lg:sticky lg:top-28 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] leading-[1.08]">
                Publications
              </h2>
              <button
                type="button"
                onClick={refresh}
                title="Refresh live citations"
                aria-label="Refresh live citations"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)] transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    status === 'syncing' ? 'animate-spin text-[var(--dither-ink)]' : ''
                  }`}
                />
              </button>
            </div>
            <p className="font-mono text-[11px] text-[var(--muted-foreground)]/75">
              * equal contribution
            </p>
          </div>

          {/* Right: Conference papers + Preprint subsection */}
          <div className="lg:col-span-9 space-y-5">
            {conferencePubs.map(renderPaper)}

            {/* Preprint Subsection */}
            <div className="pt-8 space-y-5">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                Preprint
              </h3>
              <div className="space-y-5">{preprintPubs.map(renderPaper)}</div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Lightbox preview for paper teaser figures */}
      {previewPub && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${previewPub.shortName} figure preview`}
          onClick={() => setPreviewPub(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/78 p-4 sm:p-8 backdrop-blur-sm cursor-zoom-out"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full rounded-[20px] bg-[var(--card)] p-3 sm:p-4 shadow-2xl cursor-default"
          >
            <div className="flex items-center justify-between gap-4 pb-3 px-1">
              <div className="min-w-0">
                <span className="font-mono text-xs text-[var(--dither-ink)]">
                  {previewPub.venueShort}
                </span>
                <p className="truncate text-sm font-medium text-[var(--foreground)]">
                  {previewPub.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPub(null)}
                aria-label="Close preview"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-[14px] bg-white p-2 sm:p-3">
              <img
                src={previewPub.teaser}
                alt={previewPub.title}
                className="max-h-[75vh] w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
