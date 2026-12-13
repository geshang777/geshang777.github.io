import React from 'react';

interface LogoProps {
  className?: string;
}

/** Official ByteDance 4-bar multicolor mark */
export const ByteDanceLogo: React.FC<LogoProps> = ({
  className = 'inline-block h-[15px] w-[15px] align-[-2.5px]',
}) => (
  <svg viewBox="0 0 24 24" fill="none" aria-label="ByteDance" className={className}>
    <path d="M2.5 5.2L6.1 4.1V18.8L2.5 19.9V5.2Z" fill="#325AB4" />
    <path d="M8.1 10.6L11.7 9.5V19.6L8.1 20.7V10.6Z" fill="#3C8CE7" />
    <path d="M13.7 7.8L17.3 6.7V16.8L13.7 17.9V7.8Z" fill="#00C8D7" />
    <path d="M19.3 3.4L22.9 2.3V18.6L19.3 19.7V3.4Z" fill="#78E6D0" />
  </svg>
);

/** Official Wikimedia TikTok icon */
export const TikTokLogo: React.FC<LogoProps> = ({
  className = 'inline-block h-[16px] w-[16px] align-[-3px]',
}) => (
  <img
    src="./logos/tiktok.svg"
    alt="TikTok"
    className={`rounded-[3px] object-contain ${className}`}
  />
);

/** Official Wikimedia Fudan University crest (with crisp white circular matte for Dark/Light contrast) */
export const FudanLogo: React.FC<LogoProps> = ({
  className = 'inline-block h-[19px] w-[19px] align-[-4px]',
}) => (
  <span
    className={`inline-flex items-center justify-center rounded-full bg-white p-[1.5px] shadow-[0_0_0_0.5px_rgba(0,0,0,0.08)] ${className}`}
  >
    <img
      src="./logos/fudan.svg"
      alt="Fudan University"
      className="h-full w-full object-contain"
    />
  </span>
);

/** Official Wikipedia Dalian University of Technology (DUT) crest */
export const DutLogo: React.FC<LogoProps> = ({
  className = 'inline-block h-[19px] w-[19px] align-[-4px]',
}) => (
  <span
    className={`inline-flex items-center justify-center rounded-full bg-white p-[1.5px] shadow-[0_0_0_0.5px_rgba(0,0,0,0.08)] ${className}`}
  >
    <img
      src="./logos/dut.png"
      alt="Dalian University of Technology"
      className="h-full w-full object-contain rounded-full"
    />
  </span>
);

/** Official Alibaba Group orange calligraphic 'a' logo (NOT Alibaba Cloud) */
export const AlibabaLogo: React.FC<LogoProps> = ({
  className = 'inline-block h-[16px] w-[18px] align-[-3px]',
}) => (
  <img
    src="./logos/alibaba_group.svg"
    alt="Alibaba"
    className={`object-contain ${className}`}
  />
);

/** Official Wikimedia Taobao '淘' emblem */
export const TaobaoLogo: React.FC<LogoProps> = ({
  className = 'inline-block h-[16px] w-[18px] align-[-3px]',
}) => (
  <img
    src="./logos/taobao_mark.svg"
    alt="Taobao"
    className={`object-contain ${className}`}
  />
);

export type VenueKey = 'eccv' | 'icml' | 'neurips' | 'aaai' | 'cvpr' | 'arxiv';

/** Official conference / preprint venue logos */
export const VenueLogo: React.FC<{ venue: VenueKey }> = ({ venue }) => {
  switch (venue) {
    case 'eccv':
      return (
        <span
          title="ECCV"
          className="inline-flex h-[20px] items-center justify-center rounded-[5px] bg-white px-1.5 py-0.5 shadow-[0_0_0_0.5px_rgba(0,0,0,0.12)] shrink-0"
        >
          <img
            src="./venues/eccv_png.png"
            alt="ECCV"
            className="h-[15px] w-auto object-contain"
          />
        </span>
      );
    case 'icml':
      return (
        <span
          title="ICML"
          className="inline-flex h-[20px] w-[20px] items-center justify-center rounded-[5px] bg-white p-[2px] shadow-[0_0_0_0.5px_rgba(0,0,0,0.12)] shrink-0"
        >
          <img
            src="./venues/icml_official.svg?v=2"
            alt="ICML"
            className="h-full w-full object-contain"
          />
        </span>
      );
    case 'neurips':
      return (
        <span
          title="NeurIPS"
          className="inline-flex h-[20px] w-[20px] items-center justify-center rounded-[5px] bg-white p-[2px] shadow-[0_0_0_0.5px_rgba(0,0,0,0.12)] shrink-0"
        >
          <img
            src="./venues/neurips_nav2.svg"
            alt="NeurIPS"
            className="h-full w-full object-contain"
          />
        </span>
      );
    case 'aaai':
      return (
        <span
          title="AAAI"
          className="inline-flex h-[20px] w-[20px] items-center justify-center rounded-[5px] bg-[#0e1726] p-[2.5px] border border-white/15 shrink-0"
        >
          <img
            src="./venues/aaai_mark.png"
            alt="AAAI"
            className="h-full w-full object-contain"
          />
        </span>
      );
    case 'cvpr':
      return (
        <span
          title="CVPR"
          className="inline-flex h-[20px] items-center justify-center rounded-[5px] bg-white px-1.5 py-0.5 shadow-[0_0_0_0.5px_rgba(0,0,0,0.12)] shrink-0"
        >
          <img
            src="./venues/cvpr_png.png"
            alt="CVPR"
            className="h-[13px] w-auto object-contain"
          />
        </span>
      );
    case 'arxiv':
      return (
        <span
          title="arXiv"
          className="inline-flex h-[20px] w-[20px] items-center justify-center rounded-[5px] bg-white p-[2.5px] shadow-[0_0_0_0.5px_rgba(0,0,0,0.12)] shrink-0"
        >
          <img
            src="./venues/arxiv.svg"
            alt="arXiv"
            className="h-full w-full object-contain"
          />
        </span>
      );
  }
};

/** Official-style Google Scholar geometric icon */
export const GoogleScholarIcon: React.FC<{ className?: string }> = ({
  className = 'w-[18px] h-[18px]',
}) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M12 3 1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3Zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9ZM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72Z" />
  </svg>
);
