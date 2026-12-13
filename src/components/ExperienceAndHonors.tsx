import React from 'react';
import { Github, Mail } from 'lucide-react';
import { COMPETITIONS, EDUCATION, INTERNSHIPS, PROFILE, SCHOLARSHIPS } from '../data/profile';
import {
  AlibabaLogo,
  ByteDanceLogo,
  DutLogo,
  FudanLogo,
  GoogleScholarIcon,
  TaobaoLogo,
  TikTokLogo,
} from './BrandLogos';
import { SectionStage } from './SectionStage';
import { VisitorDotMap } from './VisitorDotMap';

export const ExperienceAndHonors: React.FC = () => {
  return (
    <>
      {/* FULL-PAGE SECTION: Experience (Line-free single-column) */}
      <SectionStage id="experience">
        <div className="dcn-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-3">
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] leading-[1.08]">
                Experience
              </h2>
            </div>

            <div className="lg:col-span-9 space-y-6">
              {INTERNSHIPS.map((intern) => (
                <div
                  key={intern.company}
                  className="rounded-[20px] p-5 sm:p-6 -mx-5 sm:-mx-6 space-y-2.5 transition-colors duration-200 hover:bg-[var(--foreground)]/[0.035]"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xl font-semibold tracking-[-0.02em] text-[var(--foreground)]">
                        {intern.company}
                      </span>
                      {intern.company === 'ByteDance' ? (
                        <>
                          <ByteDanceLogo className="h-[16px] w-[16px]" />
                          <span className="text-sm text-[var(--muted-foreground)]">
                            · {intern.org}
                          </span>
                          <TikTokLogo className="h-[16px] w-[16px]" />
                        </>
                      ) : (
                        <>
                          <AlibabaLogo className="h-[17px] w-[20px]" />
                          <span className="text-sm text-[var(--muted-foreground)]">
                            · {intern.org}
                          </span>
                          <TaobaoLogo className="h-[16px] w-[18px]" />
                        </>
                      )}
                    </div>
                    <span className="font-mono text-xs text-[var(--muted-foreground)] tabular-nums">
                      {intern.period}
                    </span>
                  </div>

                  <div className="text-[15px] text-[var(--foreground)]">
                    {intern.role} ·{' '}
                    <span className="font-mono text-xs text-[var(--dither-ink)]">
                      {intern.focus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SectionStage>

      {/* FULL-PAGE SECTION: Education (Line-free single-column with CV links for labs & advisors) */}
      <SectionStage id="education">
        <div className="dcn-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-3">
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] leading-[1.08]">
                Education
              </h2>
            </div>

            <div className="lg:col-span-9 space-y-6">
              {EDUCATION.map((edu) => (
                <div
                  key={edu.institution}
                  className="rounded-[20px] p-5 sm:p-6 -mx-5 sm:-mx-6 space-y-2.5 transition-colors duration-200 hover:bg-[var(--foreground)]/[0.035]"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl font-semibold tracking-[-0.02em] text-[var(--foreground)]">
                        {edu.institution}
                      </span>
                      {edu.institution === 'Fudan University' ? (
                        <FudanLogo className="h-[20px] w-[20px]" />
                      ) : (
                        <DutLogo className="h-[20px] w-[20px]" />
                      )}
                    </div>
                    <span className="font-mono text-xs text-[var(--muted-foreground)] tabular-nums">
                      {edu.period}
                    </span>
                  </div>

                  <p className="text-[15px] text-[var(--foreground)]">
                    {edu.degree} ·{' '}
                    <a
                      href={edu.labUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--dither-ink)] underline decoration-[var(--dither-ink)]/45 underline-offset-4 hover:decoration-[var(--dither-ink)] transition-colors"
                    >
                      {edu.lab}
                    </a>
                    , <span className="text-[var(--muted-foreground)]">{edu.school}</span>
                  </p>

                  {edu.advisors.length > 0 && (
                    <p className="font-mono text-xs text-[var(--muted-foreground)]">
                      Advisors:{' '}
                      {edu.advisors.map((adv, idx) => (
                        <React.Fragment key={adv.name}>
                          <a
                            href={adv.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[var(--foreground)] underline decoration-[var(--dither-ink)]/45 underline-offset-4 hover:text-[var(--dither-ink)] hover:decoration-[var(--dither-ink)] transition-colors"
                          >
                            {adv.name}
                          </a>
                          {idx < edu.advisors.length - 1 ? ', ' : ''}
                        </React.Fragment>
                      ))}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </SectionStage>

      {/* FULL-PAGE SECTION: Honors + Whisper-Quiet Footer (Line-free single-column) */}
      <SectionStage
        id="honors"
        footer={
          <footer className="py-8">
            <div className="dcn-container flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <span className="text-xs font-mono text-[var(--muted-foreground)]/70">
                © {new Date().getFullYear()} {PROFILE.name}
              </span>

              <div className="flex items-center gap-4 text-[var(--muted-foreground)]/70">
                <a
                  href={PROFILE.scholarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Google Scholar"
                  title="Google Scholar"
                  className="hover:text-[var(--foreground)] transition-colors"
                >
                  <GoogleScholarIcon className="w-4 h-4" />
                </a>
                <a
                  href={PROFILE.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  title="GitHub"
                  className="hover:text-[var(--foreground)] transition-colors"
                >
                  <Github className="w-4 h-4" />
                </a>
                <a
                  href={`mailto:${PROFILE.email}`}
                  aria-label="Email"
                  title="Email"
                  className="hover:text-[var(--foreground)] transition-colors"
                >
                  <Mail className="w-4 h-4" />
                </a>
              </div>
            </div>
          </footer>
        }
      >
        <div className="dcn-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-3">
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] leading-[1.08]">
                Honors
              </h2>
            </div>

            <div className="lg:col-span-9 space-y-12">
              {/* Scholarships — single column, line-free */}
              <div className="space-y-4">
                <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                  Scholarships
                </h3>
                <ul className="space-y-3.5">
                  {SCHOLARSHIPS.map((title) => (
                    <li
                      key={title}
                      className="text-[16px] text-[var(--foreground)] leading-relaxed"
                    >
                      {title}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Bottom row: Competitions & Awards (left) + ClustrMaps DotMap (lower-right) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12 items-end">
                <div className="md:col-span-6 space-y-4">
                  <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                    Competitions &amp; Awards
                  </h3>
                  <ul className="space-y-3.5">
                    {COMPETITIONS.map((c) => (
                      <li
                        key={c.name}
                        className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4"
                      >
                        <span className="text-[16px] text-[var(--foreground)]">{c.name}</span>
                        <span
                          className={`font-mono text-xs shrink-0 ${
                            c.tier === 'international'
                              ? 'text-[var(--dither-ink)] font-medium'
                              : 'text-[var(--muted-foreground)]'
                          }`}
                        >
                          {c.award}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="md:col-span-6">
                  <VisitorDotMap />
                </div>
              </div>
            </div>
          </div>
        </div>
      </SectionStage>
    </>
  );
};
