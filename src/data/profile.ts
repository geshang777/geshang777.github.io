import type { VenueKey } from '../components/BrandLogos';

export interface Publication {
  id: string;
  shortName: string;
  arxivId: string;
  teaser: string;
  title: string;
  authors: { name: string; highlight?: boolean; equal?: boolean }[];
  venue: string;
  venueShort: string;
  venueKey: VenueKey;
  year: number;
  firstAuthor: boolean;
  preprint?: boolean;
  baseCitations: number;
  links: {
    pdf?: string;
    code?: string;
    project?: string;
  };
  bibtex: string;
}

export interface LinkedPerson {
  name: string;
  url: string;
}

export interface EducationItem {
  institution: string;
  ranking?: string;
  period: string;
  degree: string;
  lab: string;
  labUrl: string;
  school: string;
  advisors: LinkedPerson[];
  interests: string;
}

export interface ExperienceItem {
  company: string;
  org: string;
  role: string;
  period: string;
  focus: string;
  highlights: string;
}

export interface CompetitionItem {
  name: string;
  award: string;
  tier: 'international' | 'national' | 'regional';
}

export const LINKS = {
  fvlLab: 'https://fvl.fudan.edu.cn/',
  iiauLab: 'https://iiaulab.github.io/',
  zuxuanWu: 'https://zxwu.azurewebsites.net/',
  yugangJiang:
    'https://scholar.google.com/citations?hl=zh-CN&user=f3_FP8AAAAAJ&view_op=list_works&sortby=pubdate',
  pingpingZhang:
    'https://scholar.google.com/citations?user=MfbIbuEAAAAJ&hl=zh-CN&oi=ao',
  huchuanLu:
    'https://scholar.google.com/citations?view_op=search_authors&mauthors=huchuan+lu&hl=zh-CN&oi=ao',
};

export const PROFILE = {
  name: 'Zuyao You',
  handle: 'geshang777',
  email: 'zyyou23@m.fudan.edu.cn',
  phone: '(+86) 152 8055 3533',
  location: 'Shanghai, China',
  affiliation: 'ByteDance, TikTok',
  scholarUrl: 'https://scholar.google.com/citations?hl=en&authuser=1&user=X8Kh8uoAAAAJ',
  githubUrl: 'https://github.com/geshang777',
};

/**
 * MapMyVisitors visitor tracking configuration.
 * Register https://geshang777.github.io/ at https://mapmyvisitors.com/
 * and paste the `d=` token from the generated embed script here.
 */
export const MAPMYVISITORS_CONFIG = {
  /** The `d=` parameter from //mapmyvisitors.com/map.js?d=YOUR_TOKEN */
  siteId: 'BXo3GoewnpTA9BKUKvfzsqDZLEdTwGm85_YzX0vYduY',
  /** Direct MapMyVisitors public stats page URL */
  statsUrl: 'https://mapmyvisitors.com/web/1ca1f',
};

export const PUBLICATIONS: Publication[] = [
  {
    id: 'selfment',
    shortName: 'Selfment',
    arxivId: '2602.23759',
    teaser: './papers/selfment.png?v=2',
    title: 'Learning Accurate Segmentation Purely from Self-Supervision',
    authors: [
      { name: 'Zuyao You', highlight: true },
      { name: 'Zuxuan Wu' },
      { name: 'Yu-Gang Jiang' },
    ],
    venue: 'European Conference on Computer Vision (ECCV), 2026',
    venueShort: 'ECCV 2026',
    venueKey: 'eccv',
    year: 2026,
    firstAuthor: true,
    baseCitations: 3,
    links: {
      project: 'https://geshang777.github.io/Selfment/',
      pdf: 'https://arxiv.org/abs/2602.23759',
      code: 'https://github.com/geshang777/Selfment',
    },
    bibtex: `@inproceedings{you2026selfment,
  title     = {Learning Accurate Segmentation Purely from Self-Supervision},
  author    = {You, Zuyao and Wu, Zuxuan and Jiang, Yu-Gang},
  booktitle = {European Conference on Computer Vision (ECCV)},
  year      = {2026}
}`,
  },
  {
    id: 'videoloom',
    shortName: 'VideoLoom',
    arxivId: '2601.07290',
    teaser: './papers/videoloom.png',
    title: 'VideoLoom: A Video Large Language Model for Joint Spatial-Temporal Understanding',
    authors: [
      { name: 'Jiapeng Shi' },
      { name: 'Junke Wang' },
      { name: 'Zuyao You', highlight: true },
      { name: 'Bo He' },
      { name: 'Zuxuan Wu' },
    ],
    venue: 'International Conference on Machine Learning (ICML), 2026',
    venueShort: 'ICML 2026',
    venueKey: 'icml',
    year: 2026,
    firstAuthor: false,
    baseCitations: 8,
    links: {
      pdf: 'https://arxiv.org/abs/2601.07290',
      code: 'https://github.com/JPShi12/VideoLoom',
    },
    bibtex: `@inproceedings{shi2026videoloom,
  title     = {VideoLoom: A Video Large Language Model for Joint Spatial-Temporal Understanding},
  author    = {Shi, Jiapeng and Wang, Junke and You, Zuyao and He, Bo and Wu, Zuxuan},
  booktitle = {International Conference on Machine Learning (ICML)},
  year      = {2026}
}`,
  },
  {
    id: 'seg-r1',
    shortName: 'Seg-R1',
    arxivId: '2506.22624',
    teaser: './papers/seg-r1.png?v=2',
    title: 'Seg-R1: Segmentation Can Be Surprisingly Simple with Reinforcement Learning',
    authors: [
      { name: 'Zuyao You', highlight: true },
      { name: 'Zuxuan Wu' },
    ],
    venue: 'Annual Conference on Neural Information Processing Systems (NeurIPS) Workshop, 2025',
    venueShort: 'NeurIPS 2025',
    venueKey: 'neurips',
    year: 2025,
    firstAuthor: true,
    baseCitations: 57,
    links: {
      project: 'https://geshang777.github.io/seg-r1.github.io/',
      pdf: 'https://arxiv.org/abs/2506.22624',
      code: 'https://github.com/geshang777/Seg-R1',
    },
    bibtex: `@inproceedings{you2025segr1,
  title     = {Seg-R1: Segmentation Can Be Surprisingly Simple with Reinforcement Learning},
  author    = {You, Zuyao and Wu, Zuxuan},
  booktitle = {NeurIPS Workshop},
  year      = {2025}
}`,
  },
  {
    id: 'focus',
    shortName: 'FOCUS',
    arxivId: '2501.05238',
    teaser: './papers/focus.png?v=2',
    title: 'FOCUS: Towards Universal Foreground Segmentation',
    authors: [
      { name: 'Zuyao You', highlight: true },
      { name: 'Lingyu Kong' },
      { name: 'Lingchen Meng' },
      { name: 'Zuxuan Wu' },
    ],
    venue: 'Association for the Advancement of Artificial Intelligence (AAAI), 2025',
    venueShort: 'AAAI 2025',
    venueKey: 'aaai',
    year: 2025,
    firstAuthor: true,
    baseCitations: 21,
    links: {
      project: 'https://geshang777.github.io/focus.github.io/',
      pdf: 'https://arxiv.org/abs/2501.05238',
      code: 'https://github.com/geshang777/FOCUS',
    },
    bibtex: `@inproceedings{you2025focus,
  title     = {FOCUS: Towards Universal Foreground Segmentation},
  author    = {You, Zuyao and Kong, Lingyu and Meng, Lingchen and Wu, Zuxuan},
  booktitle = {Proceedings of the AAAI Conference on Artificial Intelligence (AAAI)},
  year      = {2025}
}`,
  },
  {
    id: 'spec',
    shortName: 'SPEC',
    arxivId: '2312.00081',
    teaser: './papers/spec.png?v=2',
    title: 'Synthesize, Diagnose, and Optimize: Towards Fine-Grained Vision-Language Understanding',
    authors: [
      { name: 'Wujian Peng' },
      { name: 'Sicheng Xie' },
      { name: 'Zuyao You', highlight: true },
      { name: 'Shiyi Lan' },
      { name: 'Zuxuan Wu' },
    ],
    venue: 'Conference on Computer Vision and Pattern Recognition (CVPR), 2024',
    venueShort: 'CVPR 2024',
    venueKey: 'cvpr',
    year: 2024,
    firstAuthor: false,
    baseCitations: 79,
    links: {
      pdf: 'https://arxiv.org/abs/2312.00081',
      code: 'https://github.com/wjpoom/SPEC',
    },
    bibtex: `@inproceedings{peng2024synthesize,
  title     = {Synthesize, Diagnose, and Optimize: Towards Fine-Grained Vision-Language Understanding},
  author    = {Peng, Wujian and Xie, Sicheng and You, Zuyao and Lan, Shiyi and Wu, Zuxuan},
  booktitle = {Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)},
  year      = {2024}
}`,
  },
  {
    id: 'gamma',
    shortName: 'GaMMA',
    arxivId: '2605.00371',
    teaser: './papers/gamma.png',
    title: 'GaMMA: Towards General Music Understanding in Large Multimodal Model',
    authors: [
      { name: 'Zuyao You', highlight: true },
      { name: 'Zhesong Yu' },
      { name: 'Mingyu Liu' },
      { name: 'Bilei Zhu' },
      { name: 'Liyao Ma' },
      { name: 'Yuan Wan' },
      { name: 'Zuxuan Wu' },
    ],
    venue: 'arXiv Preprint, 2026',
    venueShort: 'arXiv 2026',
    venueKey: 'arxiv',
    year: 2026,
    firstAuthor: true,
    preprint: true,
    baseCitations: 4,
    links: {
      pdf: 'https://arxiv.org/abs/2605.00371',
      code: 'https://github.com/geshang777/GaMMA',
    },
    bibtex: `@article{you2026gamma,
  title   = {GaMMA: Towards General Music Understanding in Large Multimodal Model},
  author  = {You, Zuyao and Yu, Zhesong and Liu, Mingyu and Zhu, Bilei and Ma, Liyao and Wan, Yuan and Wu, Zuxuan},
  journal = {arXiv preprint arXiv:2605.00371},
  year    = {2026}
}`,
  },
  {
    id: 'pix2cap',
    shortName: 'Pix2Cap-COCO',
    arxivId: '2501.13893',
    teaser: './papers/pix2cap.png',
    title: 'Pix2Cap-COCO: Advancing Visual Comprehension via Pixel-Level Captioning',
    authors: [
      { name: 'Zuyao You', highlight: true, equal: true },
      { name: 'Junke Wang', equal: true },
      { name: 'Lingyu Kong' },
      { name: 'Bo He' },
      { name: 'Zuxuan Wu' },
    ],
    venue: 'arXiv Preprint, 2026',
    venueShort: 'arXiv 2026',
    venueKey: 'arxiv',
    year: 2026,
    firstAuthor: true,
    preprint: true,
    baseCitations: 13,
    links: {
      pdf: 'https://arxiv.org/abs/2501.13893',
      code: 'https://github.com/geshang777/pix2cap',
    },
    bibtex: `@article{you2026pix2cap,
  title   = {Pix2Cap-COCO: Advancing Visual Comprehension via Pixel-Level Captioning},
  author  = {You, Zuyao and Wang, Junke and Kong, Lingyu and He, Bo and Wu, Zuxuan},
  journal = {arXiv preprint arXiv:2501.13893},
  year    = {2026}
}`,
  },
];

export const EDUCATION: EducationItem[] = [
  {
    institution: 'Fudan University',
    ranking: 'QS #26',
    period: '2023.09 — Present',
    degree: "Master's Degree, Artificial Intelligence",
    lab: 'FVL Lab',
    labUrl: LINKS.fvlLab,
    school: 'School of Computer Science and Technology',
    advisors: [
      { name: 'Zuxuan Wu', url: LINKS.zuxuanWu },
      { name: 'Yu-Gang Jiang', url: LINKS.yugangJiang },
    ],
    interests: 'Vision-Language Models, Large Multimodal Models',
  },
  {
    institution: 'Dalian University of Technology',
    ranking: 'QS #463',
    period: '2019.09 — 2023.06',
    degree: "Bachelor's Degree, Artificial Intelligence",
    lab: 'IIAU Lab',
    labUrl: LINKS.iiauLab,
    school: 'School of Artificial Intelligence',
    advisors: [],
    interests: 'Segmentation',
  },
];

export const INTERNSHIPS: ExperienceItem[] = [
  {
    company: 'ByteDance',
    org: 'TikTok',
    role: 'Research Intern',
    period: '2025',
    focus: 'Large Multimodal Models',
    highlights: 'Researched Large Multimodal Models and cross-modal understanding.',
  },
  {
    company: 'Alibaba',
    org: 'Taobao and Tmall Group',
    role: 'Research Intern',
    period: '2024',
    focus: 'AIGC; Virtual Try-on',
    highlights: 'Worked on AIGC and generative Virtual Try-on systems.',
  },
];

// Curated Scholarships in requested order
export const SCHOLARSHIPS: string[] = [
  'Outstanding Graduate of Fudan University',
  'Outstanding Student of Fudan University',
  'Xiaomi Grand Scholarship, Fudan University (only 10 recipients)',
  'Fudan University First-Class Academic Scholarship (Top 10%)',
];

// Curated Competitions & Awards
export const COMPETITIONS: CompetitionItem[] = [
  {
    name: 'RoboMaster Sim2Real',
    award: 'International First Prize',
    tier: 'international',
  },
  {
    name: 'RMUA ICRA',
    award: 'National Third Prize',
    tier: 'national',
  },
];
