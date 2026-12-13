import React from 'react';
import { LINKS, PROFILE } from '../data/profile';
import {
  AlibabaLogo,
  ByteDanceLogo,
  DutLogo,
  FudanLogo,
  TikTokLogo,
} from './BrandLogos';
import { PortraitFrame } from './PortraitFrame';
import { SectionStage } from './SectionStage';

export const BiographySection: React.FC = () => {
  return (
    <SectionStage id="biography">
      <div className="dcn-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left editorial section title */}
          <div className="lg:col-span-3">
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] leading-[1.08]">
              Biography
            </h2>
          </div>

          {/* Right: Biography text + 1:1 square Portrait */}
          <div className="lg:col-span-9 flex flex-col-reverse md:flex-row items-start md:items-center justify-between gap-10 lg:gap-14">
            <div className="flex-1 max-w-[39rem] space-y-5 text-[16px] sm:text-[17px] leading-[1.82] text-[var(--muted-foreground)]">
              <p>
                I am a researcher at{' '}
                <span className="font-medium text-[var(--foreground)] whitespace-nowrap">
                  ByteDance
                  <ByteDanceLogo className="inline-block h-[15px] w-[15px] align-[-2.5px] ml-1" />
                </span>
                ,{' '}
                <span className="font-medium text-[var(--foreground)] whitespace-nowrap">
                  TikTok
                  <TikTokLogo className="inline-block h-[15px] w-[15px] align-[-2.5px] ml-1" />
                </span>
                . Before this, I obtained my M.Sc. degree from the School of Computer Science and
                Technology at{' '}
                <span className="font-medium text-[var(--foreground)] whitespace-nowrap">
                  Fudan University
                  <FudanLogo className="inline-block h-[19px] w-[19px] align-[-4px] ml-1" />
                </span>{' '}
                (
                <a
                  href={LINKS.fvlLab}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[var(--foreground)] underline decoration-[var(--dither-ink)]/55 underline-offset-4 hover:decoration-[var(--dither-ink)] hover:text-[var(--dither-ink)] transition-colors"
                >
                  FVL Lab
                </a>
                ), supervised by{' '}
                <a
                  href={LINKS.zuxuanWu}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[var(--foreground)] underline decoration-[var(--dither-ink)]/55 underline-offset-4 hover:decoration-[var(--dither-ink)] hover:text-[var(--dither-ink)] transition-colors"
                >
                  Prof. Zuxuan Wu
                </a>{' '}
                and{' '}
                <a
                  href={LINKS.yugangJiang}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[var(--foreground)] underline decoration-[var(--dither-ink)]/55 underline-offset-4 hover:decoration-[var(--dither-ink)] hover:text-[var(--dither-ink)] transition-colors"
                >
                  Prof. Yu-Gang Jiang
                </a>
                . Previously, I interned at{' '}
                <span className="font-medium text-[var(--foreground)] whitespace-nowrap">
                  Alibaba
                  <AlibabaLogo className="inline-block h-[16px] w-[19px] align-[-3px] ml-1" />
                </span>{' '}
                (Taobao &amp; Tmall Group) and received my B.Eng. degree from{' '}
                <span className="font-medium text-[var(--foreground)] whitespace-nowrap">
                  Dalian University of Technology
                  <DutLogo className="inline-block h-[19px] w-[19px] align-[-4px] ml-1" />
                </span>{' '}
                (
                <a
                  href={LINKS.iiauLab}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[var(--foreground)] underline decoration-[var(--dither-ink)]/55 underline-offset-4 hover:decoration-[var(--dither-ink)] hover:text-[var(--dither-ink)] transition-colors"
                >
                  IIAU Lab
                </a>
                ).
              </p>

              <p>
                My research interests lie in{' '}
                <span className="font-medium text-[var(--foreground)]">
                  Vision-Language Models
                </span>
                ,{' '}
                <span className="font-medium text-[var(--foreground)]">
                  Large Multimodal Models
                </span>
                , and{' '}
                <span className="font-medium text-[var(--foreground)]">
                  Pixel-Level Visual Understanding
                </span>
                . Currently, I work on self-supervised segmentation, reinforcement learning for
                visual reasoning, and unified multimodal models.
              </p>

              <p>
                If you are interested in discussing potential collaborations, please feel free to
                email me at{' '}
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="font-mono text-[15px] font-medium text-[var(--foreground)] underline decoration-[var(--dither-ink)]/55 underline-offset-4 hover:decoration-[var(--dither-ink)] hover:text-[var(--dither-ink)] transition-colors"
                >
                  {PROFILE.email}
                </a>
                .
              </p>
            </div>

            {/* 1:1 Square Portrait Photo */}
            <div className="shrink-0">
              <PortraitFrame src="./avatar.jpg" alt="Zuyao You" />
            </div>
          </div>
        </div>
      </div>
    </SectionStage>
  );
};
