// This file holds the main code for plugins. Code in this file has access to
// the *figma document* via the figma global object.

interface MetricItem {
  primaryStat?: string;
  value?: string;
  stat?: string;
  secondaryPercentage?: string;
  label?: string;
  description?: string;
}

interface QuadrantItem {
  letter?: string;
  label?: string;
  description?: string;
}

interface SliceItem {
  label?: string;
  percentage?: number;
  amount?: string;
}

interface BarItem {
  period?: string;
  label?: string;
  value?: number;
}

interface KpiItem {
  label?: string;
  value?: string | number;
}

interface MilestoneItem {
  timeframe?: string;
  title?: string;
  description?: string;
}

interface OutcomeItem {
  index?: number | string;
  outcomeTitle?: string;
  recommendations?: Array<string | { text?: string }>;
}

interface PlanItem {
  tierName?: string;
  price?: string;
  billingCycle?: string;
  features?: string[];
}

interface SubsectionItem {
  subheading?: string;
  bullets?: string[];
}

interface TableRowItem {
  rowLabel?: string;
  cells?: string[];
}

interface SlideData {
  id: number;
  type?: string; // Title (v1)
  title?: string; // Title (v2)
  desc?: string; // Description (v1)
  subtitle?: string; // Subtitle (v2)
  description?: string; // Description (v2)
  body?: string;
  caption?: string;
  questionPrompt?: string;
  startLabel?: string;
  tag?: string;
  templateId?: string;
  isTemplatePresentation?: boolean;
  points?: Array<string | Record<string, string>>;
  cards?: Array<string | Record<string, string>>;
  columns?: Array<string | Record<string, string>>;
  sections?: Array<string | Record<string, string>>;
  components?: Array<Record<string, string>>;
  pillars?: Array<Record<string, string>>;
  bullets?: Array<string | Record<string, string>>;
  keypoints?: Array<string | Record<string, string>>;
  keyPoints?: Array<string | Record<string, string>>;
  content?: { type?: string; items?: Array<string | Record<string, string>> } | null;
  subsections?: SubsectionItem[] | null;
  plans?: PlanItem[] | null;
  columnHeaders?: string[] | null;
  rows?: TableRowItem[] | null;
  layout?: string;
  layoutId?: string;
  quote?: string;
  author?: string;
  authorRole?: string;
  sectionNumber?: string | number;
  email?: string;
  phone?: string;
  website?: string;
  percentage?: string | number;
  number?: string | number;
  label?: string;
  metrics?: MetricItem[] | null;
  quadrants?: QuadrantItem[] | null;
  slices?: SliceItem[] | null;
  chart?: { unit?: string; bars?: BarItem[] } | null;
  chartData?: {
    type?: string;
    unit?: string;
    bars?: BarItem[];
    kpis?: KpiItem[];
    slices?: SliceItem[];
    metrics?: MetricItem[];
  } | null;
  kpis?: KpiItem[] | null;
  milestones?: MilestoneItem[] | null;
  diagramData?: {
    type?: string;
    milestones?: MilestoneItem[];
    outcomes?: OutcomeItem[];
  } | null;
  outcomes?: OutcomeItem[] | null;
  imagePrompt?: string;
  imageUrl?: string;
  fallbackImageUrl?: string;
  customImageUrl?: string;
  imageBytes?: Uint8Array | number[] | null;
  mockupClass?: string;
  backgroundColor?: string;
  fontFamily?: string;
}

interface PluginMessage {
  type: string;
  slides?: SlideData[];
  message?: string;
  frameId?: string;
  layout?: string;
  theme?: string;
  uiMode?: string;
  designMatch?: boolean;
  presentationType?: string;
  addSectionHeaders?: boolean;
  addPageNumbers?: boolean;
}

interface ThemeColors {
  kind: 'pitch' | 'case' | 'client' | 'default';
  isDark: boolean;
  hasCustomBg?: boolean;
  bgColor: RGB;
  titleColor: RGB;
  coverTitleColor: RGB;
  subtitleColor: RGB;
  descColor: RGB;
  tagColor: RGB;
  tagBgColor: RGB;
  tagTextColor: RGB;
  cardBgColor: RGB;
  cardBorderColor: RGB;
  badgeBgColor: RGB;
  badgeTextColor: RGB;
  accentColor: RGB;
  accentSecondaryColor: RGB;
  deltaBgColor: RGB;
  deltaTextColor: RGB;
}

figma.showUI(__html__, {
  width: 430,
  height: 760
});

function normalizeHexColor(hex?: string): string {
  if (!hex || typeof hex !== 'string') return '';
  let clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '';
  return `#${clean.toUpperCase()}`;
}

function getHexLuminance(hex: string): number {
  const norm = normalizeHexColor(hex);
  if (!norm) return 0;
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function mixHexColors(hexA: string, hexB: string, weightB = 0.5): string {
  const normA = normalizeHexColor(hexA) || '#1E1642';
  const normB = normalizeHexColor(hexB) || '#FFFFFF';
  const w = Math.max(0, Math.min(1, weightB));
  const channels = [1, 3, 5].map((offset) => {
    const a = parseInt(normA.slice(offset, offset + 2), 16);
    const b = parseInt(normB.slice(offset, offset + 2), 16);
    return Math.round(a * (1 - w) + b * w)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  });
  return `#${channels.join('')}`;
}

function rgbToHex(color: RGB): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n * 255)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return { r, g, b };
}

function getCleanTag(tag: string | undefined, fallback = ''): string {
  if (!tag) return fallback;
  const trimmed = String(tag).trim();
  return trimmed ? trimmed.toUpperCase() : fallback;
}

function normFigmaCopy(val: string | undefined): string {
  return String(val || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function extractSlideCopy(slide: SlideData): { subtitle: string; description: string; body: string; caption: string; questionPrompt: string } {
  const seen = new Set<string>();
  const uniq = (v: string | undefined): string => {
    const raw = String(v || '').trim();
    const key = normFigmaCopy(raw);
    if (!key || seen.has(key)) return '';
    seen.add(key);
    return raw;
  };
  const subtitle = uniq(slide.subtitle);
  const description = uniq(slide.description || slide.desc);
  const body = uniq(slide.body);
  return {
    subtitle,
    description,
    body,
    caption: String(slide.caption || '').trim(),
    questionPrompt: String(slide.questionPrompt || '').trim(),
  };
}

function parseCardItem(item: string | Record<string, unknown> | undefined): { title: string; detail: string } {
  if (!item) return { title: '', detail: '' };
  if (typeof item === 'object') {
    const bullets = Array.isArray(item.bullets) ? item.bullets.filter(Boolean).join(' • ') : '';
    const features = Array.isArray(item.features) ? item.features.filter(Boolean) : [];
    const priceTag = item.price ? `${String(item.price)}${String(item.billingCycle || '')}` : '';
    const planDetail = priceTag || features.length > 0 ? [priceTag, ...features].filter(Boolean).join(' • ') : '';
    return {
      title: String(item.title || item.label || item.name || item.heading || item.subheading || item.tierName || '').trim(),
      detail: String(item.description || item.detail || item.text || item.body || bullets || planDetail || '').trim(),
    };
  }
  const str = String(item).trim();
  const colonIdx = str.indexOf(':');
  const dashIdx = str.indexOf(' - ');
  if (colonIdx > 0 && colonIdx < 65) {
    return {
      title: str.slice(0, colonIdx).trim(),
      detail: str.slice(colonIdx + 1).trim(),
    };
  }
  if (dashIdx > 0 && dashIdx < 65) {
    return {
      title: str.slice(0, dashIdx).trim(),
      detail: str.slice(dashIdx + 3).trim(),
    };
  }
  return { title: str, detail: '' };
}

function extractRichBullets(slide: SlideData): Array<string | Record<string, unknown>> {
  const contentItems = Array.isArray(slide.content?.items) ? slide.content?.items : null;
  const candidates: Array<Array<string | Record<string, unknown>> | null | undefined> = [
    slide.components,
    slide.pillars,
    slide.cards,
    slide.columns,
    slide.sections,
    slide.points,
    slide.keypoints,
    slide.keyPoints,
    slide.bullets,
    contentItems,
  ];
  let best: Array<string | Record<string, unknown>> = [];
  let bestScore = -1;
  for (const list of candidates) {
    if (!Array.isArray(list) || list.length === 0) continue;
    const hasObjs = list.some((x) => x && typeof x === 'object');
    const score = list.length * 100 + (hasObjs ? 500 : 0) + list.reduce((s, x) => s + JSON.stringify(x || '').length, 0);
    if (score > bestScore) {
      best = list;
      bestScore = score;
    }
  }
  return best;
}

function resolveSlideMetrics(slide: SlideData, maxCount: number): MetricItem[] {
  if (Array.isArray(slide.metrics) && slide.metrics.length === 0) return [];
  if (Array.isArray(slide.metrics) && slide.metrics.length > 0) {
    return slide.metrics.slice(0, maxCount).map((m) => ({
      primaryStat: String(m.primaryStat || m.value || m.stat || ''),
      secondaryPercentage: String(m.secondaryPercentage || ''),
      label: String(m.label || ''),
      description: String(m.description || ''),
    }));
  }
  if (Array.isArray(slide.chartData?.metrics) && slide.chartData.metrics.length > 0) {
    return slide.chartData.metrics.slice(0, maxCount).map((m) => ({
      primaryStat: String(m.primaryStat || m.value || m.stat || ''),
      secondaryPercentage: String(m.secondaryPercentage || ''),
      label: String(m.label || ''),
      description: String(m.description || ''),
    }));
  }
  const pts =
    (Array.isArray(slide.points) && slide.points.length > 0 && slide.points) ||
    (Array.isArray(slide.cards) && slide.cards.length > 0 && slide.cards) ||
    [];
  return pts.slice(0, maxCount).map((pt, idx) => {
    const text = typeof pt === 'string' ? pt.trim() : parseCardItem(pt).title;
    const match = text.match(/^\s*([+\-~≈]?\s*[$€£₹]?\s*\d+(?:[.,]\d+)?(?:\s?(?:%|×|x|X|K|M|B|ms|s|hrs?|days?|yrs?|\+))?)\s+(.+)$/);
    if (match) {
      const rest = match[2].trim();
      return {
        primaryStat: match[1].trim(),
        secondaryPercentage: '',
        label: rest.charAt(0).toUpperCase() + rest.slice(1),
        description: '',
      };
    }
    const splitParts = text.split(/\s*[:\-–]\s*/);
    if (splitParts.length >= 2) {
      const firstHasNum = /\d/.test(splitParts[0]);
      return {
        primaryStat: (firstHasNum ? splitParts[0] : splitParts[1]).trim(),
        secondaryPercentage: '',
        label: (firstHasNum ? splitParts.slice(1).join(' - ') : splitParts[0]).trim(),
        description: '',
      };
    }
    return {
      primaryStat: `#${idx + 1}`,
      secondaryPercentage: '',
      label: text,
      description: '',
    };
  });
}

function detectFigmaTemplateKind(slide: SlideData, allSlides: SlideData[], presentationType: string): 'pitch' | 'case' | 'client' | 'default' {
  const isTpl =
    Boolean(slide.isTemplatePresentation) ||
    Boolean(slide.templateId && slide.templateId !== 'default');
  const raw = [
    isTpl ? slide.templateId : '',
    ...allSlides.map((s) => (s.isTemplatePresentation || (s.templateId && s.templateId !== 'default') ? s.templateId : '')),
    slide.mockupClass === 'clinical-bg' ? 'case' : '',
    slide.mockupClass === 'magenta-navy' ? 'pitch' : '',
    slide.mockupClass === 'client-review-bg' ? 'client' : '',
    isTpl ? presentationType : '',
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (raw.includes('case') || raw.includes('clinical')) return 'case';
  if (raw.includes('client') || raw.includes('review')) return 'client';
  if (raw.includes('pitch') || raw.includes('freesia')) return 'pitch';
  return 'default';
}

function resolveFigmaThemeColors(
  kind: 'pitch' | 'case' | 'client' | 'default',
  theme: string,
  uiMode: string,
  designMatch: boolean,
  customBackgroundColor = ''
): ThemeColors {
  const customBgHex = kind === 'default' ? normalizeHexColor(customBackgroundColor) : '';
  if (customBgHex) {
    const lum = getHexLuminance(customBgHex);
    const dark = lum < 0.58;
    if (dark) {
      const cardHex = lum > 0.28 ? mixHexColors(customBgHex, '#111827', 0.22) : mixHexColors(customBgHex, '#FFFFFF', 0.12);
      const borderHex = mixHexColors(customBgHex, '#FFFFFF', 0.26);
      const tagHex = mixHexColors(customBgHex, '#FFFFFF', 0.18);
      return {
        kind: 'default',
        isDark: true,
        hasCustomBg: true,
        bgColor: hexToRgb(customBgHex),
        titleColor: hexToRgb('#FFFFFF'),
        coverTitleColor: hexToRgb('#FFFFFF'),
        subtitleColor: hexToRgb('#F3F4F6'),
        descColor: hexToRgb('#E5E7EB'),
        tagColor: hexToRgb('#FFFFFF'),
        tagBgColor: hexToRgb(tagHex),
        tagTextColor: hexToRgb('#FFFFFF'),
        cardBgColor: hexToRgb(cardHex),
        cardBorderColor: hexToRgb(borderHex),
        badgeBgColor: hexToRgb(mixHexColors(customBgHex, '#FFFFFF', 0.24)),
        badgeTextColor: hexToRgb('#FFFFFF'),
        accentColor: hexToRgb('#FFFFFF'),
        accentSecondaryColor: hexToRgb(mixHexColors(customBgHex, '#FFFFFF', 0.65)),
        deltaBgColor: hexToRgb('#1D484B'),
        deltaTextColor: hexToRgb('#6EE7B7'),
      };
    }
    const cardHex = customBgHex === '#FFFFFF' ? '#F8FAFC' : '#FFFFFF';
    const borderHex = mixHexColors(customBgHex, '#0F172A', 0.14);
    const tagHex = mixHexColors(customBgHex, '#0F172A', 0.08);
    return {
      kind: 'default',
      isDark: false,
      hasCustomBg: true,
      bgColor: hexToRgb(customBgHex),
      titleColor: hexToRgb('#111827'),
      coverTitleColor: hexToRgb('#111827'),
      subtitleColor: hexToRgb('#1E293B'),
      descColor: hexToRgb('#4B5563'),
      tagColor: hexToRgb('#1E293B'),
      tagBgColor: hexToRgb(tagHex),
      tagTextColor: hexToRgb('#1E293B'),
      cardBgColor: hexToRgb(cardHex),
      cardBorderColor: hexToRgb(borderHex),
      badgeBgColor: hexToRgb('#1E293B'),
      badgeTextColor: hexToRgb('#FFFFFF'),
      accentColor: hexToRgb('#1E293B'),
      accentSecondaryColor: hexToRgb('#475569'),
      deltaBgColor: hexToRgb('#DCFCE7'),
      deltaTextColor: hexToRgb('#047857'),
    };
  }

  const isDark = theme === 'dark' || (theme === 'auto' && uiMode === 'dark');
  const isMinimal = theme === 'minimal';
  const isClientDark = theme === 'dark' || theme === 'violet-indigo-dark';

  if (kind === 'pitch') {
    if (isDark) {
      return {
        kind,
        isDark: true,
        bgColor: hexToRgb('#09363C'),
        titleColor: hexToRgb('#FFFFFF'),
        coverTitleColor: hexToRgb('#FFFFFF'),
        subtitleColor: hexToRgb('#FFCEE1'),
        descColor: hexToRgb('#F8DFE9'),
        tagColor: hexToRgb('#FFFFFF'),
        tagBgColor: hexToRgb('#F52572'),
        tagTextColor: hexToRgb('#FFFFFF'),
        cardBgColor: hexToRgb('#0D3B40'),
        cardBorderColor: hexToRgb('#5E3352'),
        badgeBgColor: hexToRgb('#F52572'),
        badgeTextColor: hexToRgb('#FFFFFF'),
        accentColor: hexToRgb('#F52572'),
        accentSecondaryColor: hexToRgb('#FA66BD'),
        deltaBgColor: hexToRgb('#154A46'),
        deltaTextColor: hexToRgb('#6EE7B7'),
      };
    }
    return {
      kind,
      isDark: false,
      bgColor: hexToRgb(isMinimal ? '#FFF9FB' : '#FFF5F8'),
      titleColor: hexToRgb('#09363C'),
      coverTitleColor: hexToRgb('#09363C'),
      subtitleColor: hexToRgb('#F52572'),
      descColor: hexToRgb('#5B6B6E'),
      tagColor: hexToRgb('#FFFFFF'),
      tagBgColor: hexToRgb('#F52572'),
      tagTextColor: hexToRgb('#FFFFFF'),
      cardBgColor: hexToRgb('#FFFFFF'),
      cardBorderColor: hexToRgb('#FCC9DC'),
      badgeBgColor: hexToRgb('#F52572'),
      badgeTextColor: hexToRgb('#FFFFFF'),
      accentColor: hexToRgb('#F52572'),
      accentSecondaryColor: hexToRgb('#FA66BD'),
      deltaBgColor: hexToRgb('#EBFDF4'),
      deltaTextColor: hexToRgb('#047857'),
    };
  }

  if (kind === 'case') {
    if (isDark) {
      return {
        kind,
        isDark: true,
        bgColor: hexToRgb('#0F172A'),
        titleColor: hexToRgb('#F1F5F9'),
        coverTitleColor: hexToRgb('#FFFFFF'),
        subtitleColor: hexToRgb('#5EEAD4'),
        descColor: hexToRgb('#CBD5E1'),
        tagColor: hexToRgb('#FFFFFF'),
        tagBgColor: hexToRgb('#0D9488'),
        tagTextColor: hexToRgb('#FFFFFF'),
        cardBgColor: hexToRgb('#1E293B'),
        cardBorderColor: hexToRgb('#17545D'),
        badgeBgColor: hexToRgb('#0D9488'),
        badgeTextColor: hexToRgb('#FFFFFF'),
        accentColor: hexToRgb('#0D9488'),
        accentSecondaryColor: hexToRgb('#90C4E1'),
        deltaBgColor: hexToRgb('#174641'),
        deltaTextColor: hexToRgb('#6EE7B7'),
      };
    }
    return {
      kind,
      isDark: false,
      bgColor: hexToRgb(isMinimal ? '#F8FAFC' : '#F0FDF9'),
      titleColor: hexToRgb('#1E293B'),
      coverTitleColor: hexToRgb('#0D9488'),
      subtitleColor: hexToRgb('#0D9488'),
      descColor: hexToRgb('#64748B'),
      tagColor: hexToRgb('#FFFFFF'),
      tagBgColor: hexToRgb('#0D9488'),
      tagTextColor: hexToRgb('#FFFFFF'),
      cardBgColor: hexToRgb('#FFFFFF'),
      cardBorderColor: hexToRgb('#C7E1F0'),
      badgeBgColor: hexToRgb('#0D9488'),
      badgeTextColor: hexToRgb('#FFFFFF'),
      accentColor: hexToRgb('#0D9488'),
      accentSecondaryColor: hexToRgb('#90C4E1'),
      deltaBgColor: hexToRgb('#EBFDF4'),
      deltaTextColor: hexToRgb('#047857'),
    };
  }

  if (kind === 'client') {
    if (isClientDark) {
      return {
        kind,
        isDark: true,
        bgColor: hexToRgb('#1E1B4B'),
        titleColor: hexToRgb('#FFFFFF'),
        coverTitleColor: hexToRgb('#FFFFFF'),
        subtitleColor: hexToRgb('#DDD6FE'),
        descColor: hexToRgb('#DDD6FE'),
        tagColor: hexToRgb('#1E1B4B'),
        tagBgColor: hexToRgb('#C6BFEA'),
        tagTextColor: hexToRgb('#1E1B4B'),
        cardBgColor: hexToRgb('#2D2862'),
        cardBorderColor: hexToRgb('#6A6498'),
        badgeBgColor: hexToRgb('#C6BFEA'),
        badgeTextColor: hexToRgb('#1E1B4B'),
        accentColor: hexToRgb('#C6BFEA'),
        accentSecondaryColor: hexToRgb('#A694FF'),
        deltaBgColor: hexToRgb('#1D474D'),
        deltaTextColor: hexToRgb('#6EE7B7'),
      };
    }
    return {
      kind,
      isDark: false,
      bgColor: hexToRgb('#C6BFEA'),
      titleColor: hexToRgb('#1E1B4B'),
      coverTitleColor: hexToRgb('#1E1B4B'),
      subtitleColor: hexToRgb('#1E1B4B'),
      descColor: hexToRgb('#434343'),
      tagColor: hexToRgb('#FFFFFF'),
      tagBgColor: hexToRgb('#1E1B4B'),
      tagTextColor: hexToRgb('#FFFFFF'),
      cardBgColor: hexToRgb('#FFFFFF'),
      cardBorderColor: hexToRgb('#C7C6D2'),
      badgeBgColor: hexToRgb('#A694FF'),
      badgeTextColor: hexToRgb('#1E1B4B'),
      accentColor: hexToRgb('#1E1B4B'),
      accentSecondaryColor: hexToRgb('#A694FF'),
      deltaBgColor: hexToRgb('#E8E2FE'),
      deltaTextColor: hexToRgb('#1E1B4B'),
    };
  }

  if (isDark) {
    return {
      kind: 'default',
      isDark: true,
      bgColor: hexToRgb(designMatch ? '#251A5C' : '#141126'),
      titleColor: hexToRgb('#FFFFFF'),
      coverTitleColor: hexToRgb('#FFFFFF'),
      subtitleColor: hexToRgb('#C4B5FD'),
      descColor: hexToRgb('#C9BCEF'),
      tagColor: hexToRgb('#E9D5FF'),
      tagBgColor: hexToRgb(designMatch ? '#423775' : '#2D2748'),
      tagTextColor: hexToRgb('#E9D5FF'),
      cardBgColor: hexToRgb('#392E6D'),
      cardBorderColor: hexToRgb('#5A4E8F'),
      badgeBgColor: hexToRgb('#7C3AED'),
      badgeTextColor: hexToRgb('#FFFFFF'),
      accentColor: hexToRgb('#8B5CF6'),
      accentSecondaryColor: hexToRgb('#6366F1'),
      deltaBgColor: hexToRgb('#1D484B'),
      deltaTextColor: hexToRgb('#6EE7B7'),
    };
  }

  if (isMinimal) {
    return {
      kind: 'default',
      isDark: false,
      bgColor: hexToRgb('#FCFBF9'),
      titleColor: hexToRgb('#111827'),
      coverTitleColor: hexToRgb('#111827'),
      subtitleColor: hexToRgb('#6D28D9'),
      descColor: hexToRgb('#4B5563'),
      tagColor: hexToRgb('#334155'),
      tagBgColor: hexToRgb('#E2E8F0'),
      tagTextColor: hexToRgb('#334155'),
      cardBgColor: hexToRgb('#FFFFFF'),
      cardBorderColor: hexToRgb('#EAE6DF'),
      badgeBgColor: hexToRgb('#7C3AED'),
      badgeTextColor: hexToRgb('#FFFFFF'),
      accentColor: hexToRgb('#6366F1'),
      accentSecondaryColor: hexToRgb('#8B5CF6'),
      deltaBgColor: hexToRgb('#DCFCE7'),
      deltaTextColor: hexToRgb('#047857'),
    };
  }

  return {
    kind: 'default',
    isDark: false,
    bgColor: hexToRgb(designMatch ? '#FAF9FF' : '#F8FAFC'),
    titleColor: hexToRgb('#111827'),
    coverTitleColor: hexToRgb('#111827'),
    subtitleColor: hexToRgb('#6D28D9'),
    descColor: hexToRgb('#4B5563'),
    tagColor: hexToRgb('#7C3AED'),
    tagBgColor: hexToRgb('#EDE9FE'),
    tagTextColor: hexToRgb('#7C3AED'),
    cardBgColor: hexToRgb('#FFFFFF'),
    cardBorderColor: hexToRgb('#DDD6FE'),
    badgeBgColor: hexToRgb('#7C3AED'),
    badgeTextColor: hexToRgb('#FFFFFF'),
    accentColor: hexToRgb('#7C3AED'),
    accentSecondaryColor: hexToRgb('#A78BFA'),
    deltaBgColor: hexToRgb('#DCFCE7'),
    deltaTextColor: hexToRgb('#047857'),
  };
}

function getNextYOffset(): number {
  const existingFrames = figma.currentPage.children.filter(
    (node): node is FrameNode => node.type === "FRAME"
  );
  if (existingFrames.length > 0) {
    let maxY = -Infinity;
    for (const f of existingFrames) {
      if (f.y + f.height > maxY) {
        maxY = f.y + f.height;
      }
    }
    return maxY + 150; // 150px gap between rows
  }
  return 0;
}

figma.ui.onmessage = (msg: PluginMessage) => {
  if (msg.type === 'create-frame') {
    const createdFrames: FrameNode[] = [];
    let xOffset = 0;
    const yOffset = getNextYOffset();

    for (let i = 0; i < 8; i++) {
      const frame = figma.createFrame();
      frame.name = `SlideFlow Slide ${i + 1}`;
      frame.resize(1920, 1080);
      frame.x = xOffset;
      frame.y = yOffset;
      xOffset += 2020;
      figma.currentPage.appendChild(frame);
      createdFrames.push(frame);
    }

    figma.viewport.scrollAndZoomIntoView(createdFrames);
    figma.currentPage.selection = createdFrames;
    figma.notify("8 Frames created and selected successfully!");
  } else if (msg.type === 'generate-presentation') {
    (async () => {
      await Promise.all([
        figma.loadFontAsync({ family: "Inter", style: "Regular" }),
        figma.loadFontAsync({ family: "Inter", style: "Medium" }),
        figma.loadFontAsync({ family: "Inter", style: "Bold" }),
      ]);

      const rawSlides = msg.slides || [];
      if (rawSlides.length === 0) return;

      const theme = msg.theme || 'dark';
      const uiMode = msg.uiMode || 'dark';
      const designMatch = msg.designMatch !== false;
      const presentationType = msg.presentationType || 'pitch';

      let activeLayout = 'single';
      if (msg.layout) {
        const l = msg.layout.toLowerCase();
        if (l === 'two' || l === 'two screens' || l === 'two-screens') activeLayout = 'two';
        else if (l === 'grid' || l.includes('grid')) activeLayout = 'grid';
      }
      const addSectionHeaders = msg.addSectionHeaders !== false;
      const addPageNumbers = msg.addPageNumbers !== false;

      const normalizedSlides: SlideData[] = rawSlides.map((s: SlideData, idx: number) => {
        const isQuoteSlide = s.layout === 'quote' || s.layoutId === 'quote-highlight';
        const cleanTitle = isQuoteSlide
          ? (s.author ? `— ${s.author}` : (s.title || 'Quote').replace(/\n/g, ' '))
          : (s.title || s.type || `Slide ${idx + 1}`).replace(/\n/g, ' ');
        const cleanDesc = (s.description || s.body || s.desc || '').trim();
        const resolvedPoints = isQuoteSlide
          ? []
          : (Array.isArray(s.points) && s.points.length > 0
              ? s.points
              : Array.isArray(s.keypoints) && s.keypoints.length > 0
              ? s.keypoints
              : Array.isArray(s.keyPoints) && s.keyPoints.length > 0
              ? s.keyPoints
              : Array.isArray(s.bullets) && s.bullets.length > 0
              ? s.bullets
              : Array.isArray(s.content?.items)
              ? s.content.items
              : []);

        return {
          ...s,
          id: s.id || idx + 1,
          type: cleanTitle,
          title: cleanTitle,
          subtitle: isQuoteSlide ? (s.authorRole || s.subtitle || '') : (s.subtitle || ''),
          description: cleanDesc,
          desc: cleanDesc,
          layout: s.layout || (idx === 0 ? 'title-image' : 'two-column'),
          points: resolvedPoints,
        };
      });

      const baseFontTriple: Record<'Regular' | 'Medium' | 'Bold', FontName> = {
        Regular: { family: "Inter", style: "Regular" },
        Medium: { family: "Inter", style: "Medium" },
        Bold: { family: "Inter", style: "Bold" },
      };
      let activeFontTriple = baseFontTriple;
      const fontTripleCache = new Map<string, Record<'Regular' | 'Medium' | 'Bold', FontName>>();
      let availableFigmaFonts: Font[] | null = null;

      async function resolveSlideFontTriple(requestedFamily?: string): Promise<Record<'Regular' | 'Medium' | 'Bold', FontName>> {
        const clean = String(requestedFamily || '').trim();
        if (!clean || clean.toLowerCase() === 'default' || clean.toLowerCase() === 'inter') {
          return baseFontTriple;
        }
        const cacheKey = clean.toLowerCase();
        const cached = fontTripleCache.get(cacheKey);
        if (cached) return cached;

        if (!availableFigmaFonts && typeof figma.listAvailableFontsAsync === 'function') {
          try {
            availableFigmaFonts = await figma.listAvailableFontsAsync();
          } catch {
            availableFigmaFonts = [];
          }
        }

        const compactKey = cacheKey.replace(/[\s_-]+/g, '');
        let matchedFonts = (availableFigmaFonts || []).filter(
          (f) => f.fontName.family.toLowerCase() === cacheKey
        );
        if (matchedFonts.length === 0) {
          matchedFonts = (availableFigmaFonts || []).filter(
            (f) => f.fontName.family.replace(/[\s_-]+/g, '').toLowerCase() === compactKey
          );
        }

        const exactFamily = matchedFonts[0]?.fontName.family || clean;
        const availableStyles = new Set(matchedFonts.map((f) => f.fontName.style));
        const fallbackAvailableStyle =
          matchedFonts.find((f) => !/italic|oblique/i.test(f.fontName.style))?.fontName.style ||
          matchedFonts[0]?.fontName.style ||
          '';

        const pickStyle = async (candidates: string[], fallback: FontName): Promise<FontName> => {
          const ordered = fallbackAvailableStyle && !candidates.includes(fallbackAvailableStyle)
            ? [...candidates, fallbackAvailableStyle]
            : candidates;
          for (const st of ordered) {
            if (availableStyles.size > 0 && !availableStyles.has(st)) continue;
            try {
              const fn: FontName = { family: exactFamily, style: st };
              await figma.loadFontAsync(fn);
              return fn;
            } catch {
              // try next style candidate
            }
          }
          return fallback;
        };

        const regularFont = await pickStyle(
          ['Regular', 'Normal', 'Book', 'Roman', '400'],
          baseFontTriple.Regular
        );
        const mediumFont = await pickStyle(
          ['Medium', '500', 'SemiBold', 'Semi Bold', '600', regularFont.style],
          regularFont
        );
        const boldFont = await pickStyle(
          ['Bold', '700', 'ExtraBold', 'Extra Bold', '800', 'SemiBold', 'Semi Bold', '600', 'Black', 'Heavy', regularFont.style],
          mediumFont
        );

        const resolved = { Regular: regularFont, Medium: mediumFont, Bold: boldFont };
        fontTripleCache.set(cacheKey, resolved);
        return resolved;
      }

      function createText(
        chars: string,
        fontSize: number,
        style: 'Regular' | 'Medium' | 'Bold',
        color: RGB,
        align: 'LEFT' | 'CENTER' | 'RIGHT' = 'LEFT'
      ): TextNode {
        const node = figma.createText();
        node.fontName = activeFontTriple[style] || baseFontTriple[style];
        node.characters = chars;
        node.fontSize = fontSize;
        node.fills = [{ type: 'SOLID', color }];
        node.textAlignHorizontal = align;
        return node;
      }

      function makeAutoFrame(opts: {
        name?: string;
        direction: 'HORIZONTAL' | 'VERTICAL';
        w?: number;
        h?: number;
        primarySizing?: 'FIXED' | 'AUTO';
        counterSizing?: 'FIXED' | 'AUTO';
        primaryAlign?: 'MIN' | 'CENTER' | 'MAX' | 'SPACE_BETWEEN';
        counterAlign?: 'MIN' | 'CENTER' | 'MAX';
        spacing?: number;
        counterSpacing?: number;
        wrap?: boolean;
        padX?: number;
        padY?: number;
        clip?: boolean;
      }): FrameNode {
        const f = figma.createFrame();
        if (opts.name) f.name = opts.name;
        f.fills = [];
        f.clipsContent = opts.clip === true;
        const pSizing = opts.primarySizing || "FIXED";
        const cSizing = opts.counterSizing || "FIXED";

        f.layoutMode = opts.direction;
        if (opts.wrap) f.layoutWrap = "WRAP";

        // Lock axes to FIXED during initial resize so fixed widths/heights stick,
        // then restore any HUG axis to AUTO (f.resize forces both axes to FIXED).
        f.primaryAxisSizingMode = "FIXED";
        f.counterAxisSizingMode = "FIXED";
        if (opts.w !== undefined || opts.h !== undefined) {
          f.resize(opts.w !== undefined ? opts.w : f.width, opts.h !== undefined ? opts.h : f.height);
        }
        f.primaryAxisSizingMode = pSizing;
        f.counterAxisSizingMode = cSizing;

        if (opts.primaryAlign) f.primaryAxisAlignItems = opts.primaryAlign;
        if (opts.counterAlign) f.counterAxisAlignItems = opts.counterAlign;
        if (opts.spacing !== undefined) f.itemSpacing = opts.spacing;
        if (opts.counterSpacing !== undefined) f.counterAxisSpacing = opts.counterSpacing;
        if (opts.padX !== undefined) {
          f.paddingLeft = opts.padX;
          f.paddingRight = opts.padX;
        }
        if (opts.padY !== undefined) {
          f.paddingTop = opts.padY;
          f.paddingBottom = opts.padY;
        }
        return f;
      }

      function setHorizontalSlideContainer(c: FrameNode, spacing = 56, padX = 100, padY = 52) {
        c.layoutMode = "HORIZONTAL";
        c.primaryAxisSizingMode = "FIXED";
        c.counterAxisSizingMode = "FIXED";
        c.resize(1920, 1080);
        c.primaryAxisAlignItems = "SPACE_BETWEEN";
        c.counterAxisAlignItems = "CENTER";
        c.itemSpacing = spacing;
        c.paddingLeft = padX;
        c.paddingRight = padX;
        c.paddingTop = padY;
        c.paddingBottom = padY;
      }

      function createTagPill(tag: string, themeColors: ThemeColors): FrameNode {
        const pill = makeAutoFrame({
          name: "Tag Pill",
          direction: "HORIZONTAL",
          primarySizing: "AUTO",
          counterSizing: "AUTO",
          primaryAlign: "CENTER",
          counterAlign: "CENTER",
          padX: 28,
          padY: 11,
        });
        pill.cornerRadius = 999;
        pill.fills = [{ type: 'SOLID', color: themeColors.tagBgColor }];
        const txt = createText(tag.toUpperCase(), 21, "Bold", themeColors.tagTextColor);
        pill.appendChild(txt);
        return pill;
      }

      function createCircleBadge(label: string, size: number, themeColors: ThemeColors): FrameNode {
        const badge = makeAutoFrame({
          name: "Badge",
          direction: "HORIZONTAL",
          w: size,
          h: size,
          primarySizing: "FIXED",
          counterSizing: "FIXED",
          primaryAlign: "CENTER",
          counterAlign: "CENTER",
        });
        badge.cornerRadius = size / 2;
        badge.fills = [{ type: 'SOLID', color: themeColors.badgeBgColor }];
        const txt = createText(label, Math.round(size * 0.4), "Bold", themeColors.badgeTextColor, "CENTER");
        badge.appendChild(txt);
        return badge;
      }

      function extractImageBytes(imageBytes: unknown): Uint8Array | null {
        if (!imageBytes) return null;
        let bytes: Uint8Array | null = null;
        if (imageBytes instanceof Uint8Array) {
          bytes = imageBytes;
        } else if (Array.isArray(imageBytes)) {
          bytes = new Uint8Array(imageBytes);
        } else if (typeof imageBytes === 'object') {
          const record = imageBytes as Record<string, number>;
          const keys = Object.keys(record).sort((a, b) => Number(a) - Number(b));
          if (keys.length > 0) {
            bytes = new Uint8Array(keys.map((k) => Number(record[k]) || 0));
          }
        }
        if (!bytes || bytes.length < 4) return null;
        const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
        const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
        const isGif = bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38;
        if (!isPng && !isJpeg && !isGif) return null;
        return bytes;
      }

      function renderImage(node: RectangleNode, imageBytes: Uint8Array | number[] | null | undefined, themeColors?: ThemeColors): boolean {
        try {
          const bytes = extractImageBytes(imageBytes);
          if (!bytes) return false;
          const img = figma.createImage(bytes);
          node.fills = [{
            type: 'IMAGE',
            imageHash: img.hash,
            scaleMode: 'FILL'
          }];
          if (themeColors) {
            node.strokes = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
            node.strokeWeight = 1.5;
          }
          return true;
        } catch (err) {
          console.error("Error creating image node:", err);
          return false;
        }
      }

      function drawFigmaVisualMockup(width: number, height: number, themeColors: ThemeColors): FrameNode {
        const mock = makeAutoFrame({
          name: "UI Visual Mockup",
          direction: "VERTICAL",
          w: width,
          h: height,
          primarySizing: "FIXED",
          counterSizing: "FIXED",
          primaryAlign: "SPACE_BETWEEN",
          padX: 36,
          padY: 36,
        });
        mock.cornerRadius = 24;
        mock.fills = [{ type: 'SOLID', color: hexToRgb('#FFFFFF') }];
        mock.strokes = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
        mock.strokeWeight = 2;

        const bar = figma.createRectangle();
        bar.resize(Math.round(width * 0.45), 24);
        bar.cornerRadius = 12;
        bar.fills = [{ type: 'SOLID', color: hexToRgb('#2E256F') }];
        mock.appendChild(bar);

        const bodyRow = makeAutoFrame({
          direction: "HORIZONTAL",
          w: width - 72,
          h: height - 130,
          primarySizing: "FIXED",
          counterSizing: "FIXED",
          counterAlign: "CENTER",
          spacing: 24,
        });
        mock.appendChild(bodyRow);

        const skelCol = makeAutoFrame({
          direction: "VERTICAL",
          w: Math.round((width - 96) * 0.36),
          h: 120,
          primarySizing: "AUTO",
          counterSizing: "FIXED",
          spacing: 18,
        });
        [1, 0.8, 0.68].forEach((ratio, idx) => {
          const line = figma.createRectangle();
          line.resize(Math.round((width - 96) * 0.34 * ratio), 18);
          line.cornerRadius = 9;
          line.fills = [{ type: 'SOLID', color: hexToRgb(idx === 0 ? '#DDD6FE' : '#E5E7EB') }];
          skelCol.appendChild(line);
        });
        bodyRow.appendChild(skelCol);

        const imgBox = figma.createFrame();
        imgBox.resize(Math.round((width - 96) * 0.64), height - 140);
        imgBox.cornerRadius = 16;
        imgBox.fills = [{ type: 'SOLID', color: hexToRgb('#F5F3FF') }];
        bodyRow.appendChild(imgBox);

        return mock;
      }

      function applyDecorativeAccents(frame: FrameNode, themeColors: ThemeColors) {
        if (themeColors.kind === 'pitch') {
          const wave1 = figma.createEllipse();
          wave1.name = "Accent Wave Outer";
          wave1.resize(480, 400);
          wave1.x = 1580;
          wave1.y = -150;
          wave1.fills = [{ type: 'SOLID', color: themeColors.accentColor, opacity: 0.72 }];
          frame.appendChild(wave1);

          const wave2 = figma.createEllipse();
          wave2.name = "Accent Wave Inner";
          wave2.resize(340, 360);
          wave2.x = 1710;
          wave2.y = -60;
          wave2.fills = [{ type: 'SOLID', color: themeColors.accentSecondaryColor, opacity: 0.72 }];
          frame.appendChild(wave2);

          for (let s = 0; s < 8; s++) {
            const stripe = figma.createRectangle();
            stripe.name = `Diagonal Stripe ${s + 1}`;
            stripe.resize(10, 260);
            stripe.x = -20 + s * 34;
            stripe.y = 870;
            stripe.rotation = -45;
            stripe.fills = [{ type: 'SOLID', color: themeColors.accentColor, opacity: 0.2 }];
            frame.appendChild(stripe);
          }
          return;
        }

        if (themeColors.kind === 'case') {
          const dot = figma.createEllipse();
          dot.name = "Clinical Dot";
          dot.resize(22, 22);
          dot.x = 1700;
          dot.y = 48;
          dot.fills = [{ type: 'SOLID', color: themeColors.accentColor, opacity: 0.65 }];
          frame.appendChild(dot);

          const dash = figma.createRectangle();
          dash.name = "Clinical Bar";
          dash.resize(110, 10);
          dash.x = 1736;
          dash.y = 54;
          dash.cornerRadius = 5;
          dash.fills = [{ type: 'SOLID', color: themeColors.accentSecondaryColor, opacity: 0.65 }];
          frame.appendChild(dash);

          const cornerGlow = figma.createEllipse();
          cornerGlow.name = "Clinical Corner Glow";
          cornerGlow.resize(440, 440);
          cornerGlow.x = -180;
          cornerGlow.y = 780;
          cornerGlow.fills = [{ type: 'SOLID', color: themeColors.accentSecondaryColor, opacity: 0.2 }];
          frame.appendChild(cornerGlow);
          return;
        }

        if (themeColors.kind === 'client') {
          const dotPalette = [themeColors.accentSecondaryColor, hexToRgb('#FFFFFF'), themeColors.titleColor];
          dotPalette.forEach((c, idx) => {
            const dot = figma.createEllipse();
            dot.name = `Doodle Dot ${idx + 1}`;
            dot.resize(22, 22);
            dot.x = 1744 + idx * 34;
            dot.y = 48;
            dot.fills = [{ type: 'SOLID', color: c }];
            dot.strokes = [{ type: 'SOLID', color: hexToRgb('#1E1B4B') }];
            dot.strokeWeight = 1.8;
            frame.appendChild(dot);
          });

          const note1 = figma.createRectangle();
          note1.name = "Sticky Doodle 1";
          note1.resize(44, 44);
          note1.x = 46;
          note1.y = 1004;
          note1.rotation = 6;
          note1.cornerRadius = 6;
          note1.fills = [{ type: 'SOLID', color: hexToRgb('#FEF08A'), opacity: 0.72 }];
          note1.strokes = [{ type: 'SOLID', color: hexToRgb('#1E1B4B'), opacity: 0.45 }];
          note1.strokeWeight = 1.5;
          frame.appendChild(note1);

          const note2 = figma.createRectangle();
          note2.name = "Sticky Doodle 2";
          note2.resize(44, 44);
          note2.x = 100;
          note2.y = 1008;
          note2.rotation = -3;
          note2.cornerRadius = 6;
          note2.fills = [{ type: 'SOLID', color: hexToRgb('#DDD6FE'), opacity: 0.72 }];
          note2.strokes = [{ type: 'SOLID', color: hexToRgb('#1E1B4B'), opacity: 0.45 }];
          note2.strokeWeight = 1.5;
          frame.appendChild(note2);
          return;
        }

        if (designMatch && !themeColors.hasCustomBg) {
          const orb1 = figma.createEllipse();
          orb1.name = "Ambient Glow 1";
          orb1.resize(520, 520);
          orb1.x = 1520;
          orb1.y = -170;
          orb1.fills = [{ type: 'SOLID', color: themeColors.accentColor, opacity: 0.28 }];
          frame.appendChild(orb1);

          const orb2 = figma.createEllipse();
          orb2.name = "Ambient Glow 2";
          orb2.resize(580, 420);
          orb2.x = 1320;
          orb2.y = 770;
          orb2.fills = [{ type: 'SOLID', color: themeColors.accentSecondaryColor, opacity: 0.25 }];
          frame.appendChild(orb2);
        }
      }

      function addHeaderSection(
        parent: FrameNode,
        themeColors: ThemeColors,
        opts: {
          tag?: string;
          title?: string;
          copy?: { subtitle: string; description: string; body: string };
          width: number;
          showTag?: boolean;
          titleSize?: number;
          subSize?: number;
          descSize?: number;
        }
      ) {
        if (opts.showTag && opts.tag && addSectionHeaders) {
          parent.appendChild(createTagPill(opts.tag, themeColors));
        }
        if (opts.title) {
          const tSize = opts.titleSize || 54;
          const titleNode = createText(opts.title, tSize, "Bold", themeColors.titleColor);
          titleNode.lineHeight = { value: Math.round(tSize * 1.18), unit: "PIXELS" };
          titleNode.resize(opts.width, Math.round(tSize * 1.2));
          titleNode.textAutoResize = "HEIGHT";
          parent.appendChild(titleNode);
        }
        const copy = opts.copy || { subtitle: '', description: '', body: '' };
        if (copy.subtitle) {
          const sSize = opts.subSize || 27;
          const subNode = createText(copy.subtitle, sSize, "Bold", themeColors.subtitleColor);
          subNode.lineHeight = { value: Math.round(sSize * 1.32), unit: "PIXELS" };
          subNode.resize(opts.width, Math.round(sSize * 1.35));
          subNode.textAutoResize = "HEIGHT";
          parent.appendChild(subNode);
        }
        if (copy.description) {
          const dSize = opts.descSize || 22;
          const descNode = createText(copy.description, dSize, "Regular", themeColors.descColor);
          descNode.lineHeight = { value: Math.round(dSize * 1.42), unit: "PIXELS" };
          descNode.resize(opts.width, 40);
          descNode.textAutoResize = "HEIGHT";
          parent.appendChild(descNode);
        }
        if (copy.body) {
          const bSize = Math.max(20, (opts.descSize || 22) - 1);
          const bodyNode = createText(copy.body, bSize, "Regular", themeColors.descColor);
          bodyNode.lineHeight = { value: Math.round(bSize * 1.42), unit: "PIXELS" };
          bodyNode.resize(opts.width, 40);
          bodyNode.textAutoResize = "HEIGHT";
          parent.appendChild(bodyNode);
        }
      }

      function createStyledCard(
        w: number,
        h: number,
        themeColors: ThemeColors,
        pad = 34,
        autoHeight = false
      ): FrameNode {
        const card = makeAutoFrame({
          direction: "VERTICAL",
          w,
          h: autoHeight ? 120 : h,
          primarySizing: autoHeight ? "AUTO" : "FIXED",
          counterSizing: "FIXED",
          primaryAlign: "MIN",
          counterAlign: "MIN",
          spacing: 16,
          padX: pad,
          padY: pad,
        });
        card.cornerRadius = 22;
        card.fills = [{ type: 'SOLID', color: themeColors.cardBgColor }];
        card.strokes = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
        card.strokeWeight = themeColors.kind === 'client' ? 2.5 : 1.75;
        return card;
      }

      function buildSingleSlideContent(frame: FrameNode, slide: SlideData, themeColors: ThemeColors) {
        const layout = String(slide.layout || 'title-image').toLowerCase();
        const lid = String(slide.layoutId || '').toLowerCase();
        const cleanTitle = (slide.title || '').replace(/\n/g, ' ').trim();
        const copy = extractSlideCopy(slide);
        const rawBullets = extractRichBullets(slide);
        const validImgBytes = extractImageBytes(slide.imageBytes);
        const hasImage = Boolean(validImgBytes);

        // 1. Cover
        if (lid === 'cover-title' || layout === 'cover') {
          if (themeColors.kind === 'pitch') {
            const box = makeAutoFrame({
              name: "Pitch Cover Content",
              direction: "VERTICAL",
              w: 1920,
              h: 1080,
              primarySizing: "FIXED",
              counterSizing: "FIXED",
              primaryAlign: "CENTER",
              counterAlign: "MIN",
              spacing: 28,
            });
            box.paddingLeft = 140;
            box.paddingRight = 240;
            frame.appendChild(box);

            const t = createText(cleanTitle || 'Presentation', 88, "Bold", themeColors.coverTitleColor);
            t.resize(1460, 120);
            t.textAutoResize = "HEIGHT";
            box.appendChild(t);
            if (copy.subtitle) {
              const s = createText(copy.subtitle, 34, "Bold", themeColors.subtitleColor);
              s.resize(1340, 50);
              s.textAutoResize = "HEIGHT";
              box.appendChild(s);
            }
            if (copy.description) {
              const d = createText(copy.description, 24, "Regular", themeColors.descColor);
              d.lineHeight = { value: 36, unit: "PIXELS" };
              d.resize(1340, 50);
              d.textAutoResize = "HEIGHT";
              box.appendChild(d);
            }
            if (copy.body) {
              const b = createText(copy.body, 22, "Regular", themeColors.descColor);
              b.lineHeight = { value: 33, unit: "PIXELS" };
              b.resize(1340, 50);
              b.textAutoResize = "HEIGHT";
              box.appendChild(b);
            }
            return;
          }

          if (themeColors.kind === 'client') {
            const row = makeAutoFrame({
              name: "Client Cover Content",
              direction: "HORIZONTAL",
              w: 1920,
              h: 1080,
              primarySizing: "FIXED",
              counterSizing: "FIXED",
              primaryAlign: "CENTER",
              counterAlign: "CENTER",
              spacing: 72,
              padX: 110,
            });
            frame.appendChild(row);

            const leftCol = makeAutoFrame({
              direction: "VERTICAL",
              w: 1000,
              h: 200,
              primarySizing: "AUTO",
              counterSizing: "FIXED",
              primaryAlign: "CENTER",
              counterAlign: "MIN",
              spacing: 24,
            });
            row.appendChild(leftCol);

            if (copy.subtitle) {
              const eye = createText(copy.subtitle.toUpperCase(), 26, "Bold", themeColors.subtitleColor);
              eye.resize(980, 40);
              eye.textAutoResize = "HEIGHT";
              leftCol.appendChild(eye);
            }
            const t = createText(cleanTitle || 'Client Review', 76, "Bold", themeColors.coverTitleColor);
            t.resize(980, 100);
            t.textAutoResize = "HEIGHT";
            leftCol.appendChild(t);
            if (copy.description) {
              const d = createText(copy.description, 25, "Medium", themeColors.descColor);
              d.lineHeight = { value: 36, unit: "PIXELS" };
              d.resize(980, 50);
              d.textAutoResize = "HEIGHT";
              leftCol.appendChild(d);
            }
            if (copy.body) {
              const b = createText(copy.body, 23, "Regular", themeColors.descColor);
              b.lineHeight = { value: 34, unit: "PIXELS" };
              b.resize(980, 50);
              b.textAutoResize = "HEIGHT";
              leftCol.appendChild(b);
            }

            const summaryCard = createStyledCard(600, 450, themeColors, 36, true);
            summaryCard.name = "Executive Summary Card";
            summaryCard.itemSpacing = 20;
            const headRow = makeAutoFrame({
              direction: "HORIZONTAL",
              w: 528,
              h: 36,
              primarySizing: "FIXED",
              counterSizing: "FIXED",
              primaryAlign: "SPACE_BETWEEN",
              counterAlign: "CENTER",
            });
            headRow.appendChild(createText("EXECUTIVE SUMMARY", 20, "Bold", themeColors.titleColor));
            const greenDot = figma.createEllipse();
            greenDot.resize(18, 18);
            greenDot.fills = [{ type: 'SOLID', color: hexToRgb('#10B981') }];
            headRow.appendChild(greenDot);
            summaryCard.appendChild(headRow);

            const twoGrid = makeAutoFrame({
              direction: "HORIZONTAL",
              w: 528,
              h: 130,
              primarySizing: "FIXED",
              counterSizing: "FIXED",
              spacing: 18,
            });
            [
              { label: "Focus", val: "Strategic", fill: themeColors.isDark ? '#3B337A' : '#E5E0FE' },
              { label: "Status", val: "Active", fill: themeColors.isDark ? '#3B337A' : '#FEF4A4' },
            ].forEach((tile) => {
              const tBox = makeAutoFrame({
                direction: "VERTICAL",
                w: 255,
                h: 130,
                primarySizing: "FIXED",
                counterSizing: "FIXED",
                primaryAlign: "CENTER",
                spacing: 8,
                padX: 22,
                padY: 18,
              });
              tBox.cornerRadius = 14;
              tBox.fills = [{ type: 'SOLID', color: hexToRgb(tile.fill) }];
              tBox.strokes = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
              tBox.strokeWeight = 1.5;
              tBox.appendChild(createText(tile.label, 20, "Bold", themeColors.titleColor));
              tBox.appendChild(createText(tile.val, 18, "Regular", themeColors.descColor));
              twoGrid.appendChild(tBox);
            });
            summaryCard.appendChild(twoGrid);

            const prioRow = makeAutoFrame({
              direction: "HORIZONTAL",
              w: 528,
              h: 88,
              primarySizing: "FIXED",
              counterSizing: "FIXED",
              primaryAlign: "SPACE_BETWEEN",
              counterAlign: "CENTER",
              padX: 24,
            });
            prioRow.cornerRadius = 14;
            prioRow.fills = [{ type: 'SOLID', color: themeColors.isDark ? hexToRgb('#3B337A') : hexToRgb('#FFFFFF') }];
            prioRow.strokes = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
            prioRow.strokeWeight = 1.5;
            prioRow.appendChild(createText("Priority", 20, "Bold", themeColors.titleColor));
            prioRow.appendChild(createText("Top Tier", 22, "Bold", themeColors.titleColor));
            summaryCard.appendChild(prioRow);

            row.appendChild(summaryCard);
            return;
          }

          const coverTitle = themeColors.kind === 'case' ? cleanTitle.toUpperCase() : cleanTitle;
          const coverExtra = [copy.description, copy.body].filter(Boolean).join('\n\n');
          drawCoverCard(frame, coverTitle, copy.subtitle, getCleanTag(slide.tag), themeColors, coverExtra, []);
          return;
        }

        // 2. Closing / Thank You
        if (lid === 'closing-thanks' || layout === 'closing' || getCleanTag(slide.tag) === 'THANK YOU' || /thank\s*you/i.test(cleanTitle)) {
          const box = makeAutoFrame({
            name: "Closing Slide Content",
            direction: "VERTICAL",
            w: 1920,
            h: 1080,
            primarySizing: "FIXED",
            counterSizing: "FIXED",
            primaryAlign: "CENTER",
            counterAlign: "CENTER",
            spacing: 28,
            padX: 180,
          });
          frame.appendChild(box);

          if (themeColors.kind !== 'client' && addSectionHeaders) {
            box.appendChild(createTagPill(getCleanTag(slide.tag, 'THANK YOU'), themeColors));
          }
          const h = createText(
            cleanTitle || (themeColors.kind === 'client' ? 'Thanks!' : 'THANK YOU'),
            100,
            "Bold",
            themeColors.kind === 'client' ? themeColors.coverTitleColor : themeColors.accentColor,
            "CENTER"
          );
          h.resize(1500, 120);
          h.textAutoResize = "HEIGHT";
          box.appendChild(h);

          const subText = copy.subtitle || (themeColors.kind === 'client' ? 'Do you have any questions?' : '');
          if (subText) {
            const s = createText(subText, 34, "Bold", themeColors.subtitleColor, "CENTER");
            s.resize(1340, 52);
            s.textAutoResize = "HEIGHT";
            box.appendChild(s);
          }
          if (copy.questionPrompt && copy.questionPrompt !== subText) {
            const q = createText(copy.questionPrompt, 28, "Bold", themeColors.titleColor, "CENTER");
            q.resize(1300, 48);
            q.textAutoResize = "HEIGHT";
            box.appendChild(q);
          }
          if (copy.description) {
            const d = createText(copy.description, 25, "Regular", themeColors.descColor, "CENTER");
            d.lineHeight = { value: 36, unit: "PIXELS" };
            d.resize(1260, 50);
            d.textAutoResize = "HEIGHT";
            box.appendChild(d);
          }
          if (copy.body) {
            const b = createText(copy.body, 23, "Regular", themeColors.descColor, "CENTER");
            b.lineHeight = { value: 34, unit: "PIXELS" };
            b.resize(1260, 50);
            b.textAutoResize = "HEIGHT";
            box.appendChild(b);
          }
          if (themeColors.kind === 'client' || slide.email || slide.phone || slide.website) {
            const contacts = [
              slide.email || (themeColors.kind === 'client' ? 'team@project.com' : ''),
              slide.phone || (themeColors.kind === 'client' ? '+1 555 0192' : ''),
              slide.website || (themeColors.kind === 'client' ? 'yourwebsite.com' : ''),
            ].filter(Boolean);
            if (contacts.length > 0) {
              const cRow = makeAutoFrame({
                direction: "HORIZONTAL",
                primarySizing: "AUTO",
                counterSizing: "AUTO",
                spacing: 28,
              });
              contacts.forEach((val) => {
                const chip = makeAutoFrame({
                  direction: "HORIZONTAL",
                  w: 400,
                  h: 76,
                  primarySizing: "FIXED",
                  counterSizing: "FIXED",
                  primaryAlign: "CENTER",
                  counterAlign: "CENTER",
                  padX: 20,
                });
                chip.cornerRadius = 38;
                chip.fills = [{ type: 'SOLID', color: themeColors.cardBgColor }];
                chip.strokes = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
                chip.strokeWeight = 1.8;
                chip.appendChild(createText(val, 21, "Bold", themeColors.titleColor, "CENTER"));
                cRow.appendChild(chip);
              });
              box.appendChild(cRow);
            }
          }
          return;
        }

        // 3. Section Divider
        if (lid === 'section-divider') {
          const box = makeAutoFrame({
            name: "Section Divider",
            direction: "VERTICAL",
            w: 1920,
            h: 1080,
            primarySizing: "FIXED",
            counterSizing: "FIXED",
            primaryAlign: "CENTER",
            counterAlign: "CENTER",
            spacing: 26,
            padX: 180,
          });
          frame.appendChild(box);

          box.appendChild(createText(String(slide.sectionNumber || '01'), 132, "Bold", themeColors.accentColor, "CENTER"));
          const t = createText(cleanTitle || 'Section', 72, "Bold", themeColors.titleColor, "CENTER");
          t.resize(1400, 96);
          t.textAutoResize = "HEIGHT";
          box.appendChild(t);
          if (copy.subtitle) {
            const s = createText(copy.subtitle, 32, "Bold", themeColors.subtitleColor, "CENTER");
            s.resize(1240, 50);
            s.textAutoResize = "HEIGHT";
            box.appendChild(s);
          }
          if (copy.description) {
            const d = createText(copy.description, 25, "Regular", themeColors.descColor, "CENTER");
            d.resize(1240, 50);
            d.textAutoResize = "HEIGHT";
            box.appendChild(d);
          }
          return;
        }

        // 4. Quote Slide
        if (layout === 'quote' || lid === 'quote-highlight') {
          const cleanQuote = (slide.quote || '').trim();
          const quoteText = cleanQuote || copy.subtitle || copy.description || cleanTitle;
          const attrParts = [slide.author, slide.authorRole].map((v) => (v ? String(v).trim() : '')).filter(Boolean);
          const attribution = attrParts.length > 0 ? `— ${attrParts.join(', ')}` : `— ${cleanTitle || 'Key Perspective'}`;

          if (themeColors.kind === 'client') {
            const row = makeAutoFrame({
              name: "Client Quote",
              direction: "HORIZONTAL",
              w: 1920,
              h: 1080,
              primarySizing: "FIXED",
              counterSizing: "FIXED",
              primaryAlign: "CENTER",
              counterAlign: "CENTER",
              spacing: 64,
              padX: 110,
            });
            frame.appendChild(row);

            const qCol = makeAutoFrame({
              direction: "VERTICAL",
              w: 1040,
              h: 300,
              primarySizing: "AUTO",
              counterSizing: "FIXED",
              primaryAlign: "CENTER",
              spacing: 24,
            });
            row.appendChild(qCol);

            qCol.appendChild(createText("“", 116, "Bold", themeColors.accentColor));
            const qNode = createText(quoteText, 46, "Bold", themeColors.titleColor);
            qNode.lineHeight = { value: 62, unit: "PIXELS" };
            qNode.resize(1020, 200);
            qNode.textAutoResize = "HEIGHT";
            qCol.appendChild(qNode);
            qCol.appendChild(createText(attribution, 26, "Bold", themeColors.descColor));

            const sideCard = createStyledCard(560, 400, themeColors, 36, true);
            sideCard.appendChild(createText("KEY PERSPECTIVE", 22, "Bold", themeColors.titleColor));
            const body = createText(copy.description || copy.body || "Authoritative perspective and verified evaluation from key stakeholders.", 22, "Regular", themeColors.descColor);
            body.lineHeight = { value: 32, unit: "PIXELS" };
            body.resize(488, 120);
            body.textAutoResize = "HEIGHT";
            sideCard.appendChild(body);
            row.appendChild(sideCard);
          } else {
            const box = makeAutoFrame({
              name: "Quote Highlight",
              direction: "VERTICAL",
              w: 1920,
              h: 1080,
              primarySizing: "FIXED",
              counterSizing: "FIXED",
              primaryAlign: "CENTER",
              counterAlign: "CENTER",
              spacing: 30,
              padX: 180,
            });
            frame.appendChild(box);

            box.appendChild(createText("“", 120, "Bold", themeColors.accentColor, "CENTER"));
            const qSize = quoteText.length > 180 ? 40 : 52;
            const qNode = createText(quoteText, qSize, "Bold", themeColors.titleColor, "CENTER");
            qNode.lineHeight = { value: Math.round(qSize * 1.32), unit: "PIXELS" };
            qNode.resize(1460, 200);
            qNode.textAutoResize = "HEIGHT";
            box.appendChild(qNode);
            box.appendChild(createTagPill(attribution, themeColors));
          }
          return;
        }

        // Standard Vertically-Centered Content Container for All Interior Slides (1920x1080 FIXED!)
        const container = makeAutoFrame({
          name: "Slide Content",
          direction: "VERTICAL",
          w: 1920,
          h: 1080,
          primarySizing: "FIXED",
          counterSizing: "FIXED",
          primaryAlign: "CENTER",
          counterAlign: "MIN",
          spacing: 30,
          padX: 100,
          padY: 64,
        });
        frame.appendChild(container);

        // 5. Cohort Data Table (`rows` & `columnHeaders`)
        if ((Array.isArray(slide.columnHeaders) && slide.columnHeaders.length > 0 && Array.isArray(slide.rows) && slide.rows.length > 0) || lid === 'cohort-data-table') {
          const headers = ['Group', ...(slide.columnHeaders || ['Category', 'Value'])];
          const rowsData = slide.rows || [];
          addHeaderSection(container, themeColors, {
            tag: getCleanTag(slide.tag, 'DATA SUMMARY'),
            title: cleanTitle,
            copy,
            width: 1720,
            showTag: true,
          });
          const colW = Math.floor(1720 / Math.max(headers.length, 1));
          const tableFrame = makeAutoFrame({
            direction: "VERTICAL",
            w: 1720,
            h: 200,
            primarySizing: "AUTO",
            counterSizing: "FIXED",
            spacing: 0,
          });
          tableFrame.cornerRadius = 18;
          tableFrame.clipsContent = true;
          tableFrame.strokes = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
          tableFrame.strokeWeight = 1.75;
          container.appendChild(tableFrame);

          const hRow = makeAutoFrame({
            direction: "HORIZONTAL",
            w: 1720,
            h: 68,
            primarySizing: "FIXED",
            counterSizing: "FIXED",
            counterAlign: "CENTER",
          });
          hRow.fills = [{ type: 'SOLID', color: themeColors.badgeBgColor }];
          headers.forEach((hd) => {
            const cell = makeAutoFrame({ direction: "HORIZONTAL", w: colW, h: 68, counterAlign: "CENTER", padX: 24 });
            cell.appendChild(createText(String(hd), 21, "Bold", themeColors.badgeTextColor));
            hRow.appendChild(cell);
          });
          tableFrame.appendChild(hRow);

          rowsData.forEach((r) => {
            const cells = Array.isArray(r.cells) ? r.cells : [];
            const dRow = makeAutoFrame({
              direction: "HORIZONTAL",
              w: 1720,
              h: 64,
              primarySizing: "FIXED",
              counterSizing: "FIXED",
              counterAlign: "CENTER",
            });
            dRow.fills = [{ type: 'SOLID', color: themeColors.cardBgColor }];
            dRow.strokes = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
            dRow.strokeWeight = 1;
            const c0 = makeAutoFrame({ direction: "HORIZONTAL", w: colW, h: 64, counterAlign: "CENTER", padX: 24 });
            c0.appendChild(createText(String(r.rowLabel || ''), 20, "Bold", themeColors.titleColor));
            dRow.appendChild(c0);
            (slide.columnHeaders || []).forEach((_, cIdx) => {
              const ci = makeAutoFrame({ direction: "HORIZONTAL", w: colW, h: 64, counterAlign: "CENTER", padX: 24 });
              ci.appendChild(createText(String(cells[cIdx] ?? ''), 20, "Regular", themeColors.descColor));
              dRow.appendChild(ci);
            });
            tableFrame.appendChild(dRow);
          });
          return;
        }

        // 6. Pricing Plans (`slide.plans`)
        if (Array.isArray(slide.plans) && slide.plans.length > 0) {
          addHeaderSection(container, themeColors, {
            tag: getCleanTag(slide.tag, 'PLANS'),
            title: cleanTitle,
            copy,
            width: 1720,
            showTag: true,
          });
          const count = Math.min(slide.plans.length, 3);
          const cardW = Math.floor((1720 - (count - 1) * 28) / count);
          const row = makeAutoFrame({
            direction: "HORIZONTAL",
            w: 1720,
            h: 200,
            primarySizing: "FIXED",
            counterSizing: "AUTO",
            spacing: 28,
          });
          container.appendChild(row);
          slide.plans.slice(0, 3).forEach((p, pIdx) => {
            const card = createStyledCard(cardW, 340, themeColors, 34, true);
            card.appendChild(createText(String(p.tierName || `Plan ${pIdx + 1}`), 26, "Bold", themeColors.titleColor));
            card.appendChild(createText(`${p.price || ''}${p.billingCycle || ''}`, 42, "Bold", themeColors.accentColor));
            (p.features || []).forEach((f) => {
              const fn = createText(`• ${f}`, 20, "Regular", themeColors.descColor);
              fn.resize(cardW - 68, 30);
              fn.textAutoResize = "HEIGHT";
              card.appendChild(fn);
            });
            row.appendChild(card);
          });
          return;
        }

        // 7. Narrative Subsections (`slide.subsections`)
        if (Array.isArray(slide.subsections) && slide.subsections.length > 0 && lid !== 'table-of-contents') {
          addHeaderSection(container, themeColors, {
            tag: getCleanTag(slide.tag, 'DISCUSSION'),
            title: cleanTitle,
            copy,
            width: 1720,
            showTag: true,
          });
          const subs = slide.subsections;
          const cols = Math.min(subs.length, 3);
          const cardW = Math.floor((1720 - (cols - 1) * 26) / cols);
          const grid = makeAutoFrame({
            direction: "HORIZONTAL",
            w: 1720,
            h: 200,
            primarySizing: "FIXED",
            counterSizing: "AUTO",
            spacing: 26,
            counterSpacing: 24,
            wrap: true,
          });
          container.appendChild(grid);
          subs.forEach((s, sIdx) => {
            const card = createStyledCard(cardW, 300, themeColors, 32, true);
            const sh = createText(String(s.subheading || `Section ${sIdx + 1}`), 26, "Bold", themeColors.subtitleColor);
            sh.resize(cardW - 64, 36);
            sh.textAutoResize = "HEIGHT";
            card.appendChild(sh);
            (s.bullets || []).forEach((b) => {
              const bn = createText(`• ${b}`, 21, "Regular", themeColors.titleColor);
              bn.lineHeight = { value: 30, unit: "PIXELS" };
              bn.resize(cardW - 64, 32);
              bn.textAutoResize = "HEIGHT";
              card.appendChild(bn);
            });
            grid.appendChild(card);
          });
          return;
        }

        // 8. Table of Contents / Agenda
        if (lid === 'table-of-contents' || lid === 'agenda' || getCleanTag(slide.tag) === 'AGENDA') {
          const sections = rawBullets.length > 0 ? rawBullets : ['Executive Overview', 'Core Framework', 'Metrics', 'Roadmap'];
          addHeaderSection(container, themeColors, {
            tag: getCleanTag(slide.tag, 'AGENDA'),
            title: cleanTitle || 'Table of Contents',
            copy,
            width: 1720,
            showTag: themeColors.kind !== 'client',
          });
          const grid = makeAutoFrame({
            direction: "HORIZONTAL",
            w: 1720,
            h: 200,
            primarySizing: "FIXED",
            counterSizing: "AUTO",
            spacing: 28,
            counterSpacing: 26,
            wrap: true,
          });
          container.appendChild(grid);

          sections.forEach((sec, sIdx) => {
            const p = parseCardItem(sec);
            const card = createStyledCard(846, 170, themeColors, 32, true);
            const row = makeAutoFrame({
              direction: "HORIZONTAL",
              w: 782,
              h: 64,
              primarySizing: "FIXED",
              counterSizing: "AUTO",
              counterAlign: "CENTER",
              spacing: 22,
            });
            row.appendChild(createCircleBadge(`0${sIdx + 1}`, 60, themeColors));
            const tNode = createText(p.title, 27, "Bold", themeColors.titleColor);
            tNode.resize(696, 40);
            tNode.textAutoResize = "HEIGHT";
            row.appendChild(tNode);
            card.appendChild(row);
            if (p.detail) {
              const dNode = createText(p.detail, 21, "Regular", themeColors.descColor);
              dNode.lineHeight = { value: 30, unit: "PIXELS" };
              dNode.resize(782, 40);
              dNode.textAutoResize = "HEIGHT";
              card.appendChild(dNode);
            }
            grid.appendChild(card);
          });
          return;
        }

        // 9. Outcomes & Recommendations Tree
        const outcomesList =
          (Array.isArray(slide.outcomes) && slide.outcomes.length > 0 && slide.outcomes) ||
          (Array.isArray(slide.diagramData?.outcomes) && slide.diagramData.outcomes.length > 0 && slide.diagramData.outcomes) ||
          null;
        if (lid === 'outcomes-recommendations-tree' && outcomesList) {
          addHeaderSection(container, themeColors, {
            tag: getCleanTag(slide.tag, 'RECOMMENDATIONS'),
            title: cleanTitle,
            copy,
            width: 1720,
            showTag: true,
          });
          const cols = Math.min(outcomesList.length, 3);
          const cardW = Math.floor((1720 - (cols - 1) * 26) / cols);
          const grid = makeAutoFrame({
            direction: "HORIZONTAL",
            w: 1720,
            h: 200,
            primarySizing: "FIXED",
            counterSizing: "AUTO",
            spacing: 26,
            counterSpacing: 24,
            wrap: true,
          });
          container.appendChild(grid);
          outcomesList.forEach((o, oIdx) => {
            const card = createStyledCard(cardW, 340, themeColors, 32, true);
            const topRow = makeAutoFrame({
              direction: "HORIZONTAL",
              w: cardW - 64,
              h: 56,
              primarySizing: "FIXED",
              counterSizing: "AUTO",
              counterAlign: "CENTER",
              spacing: 16,
            });
            topRow.appendChild(createCircleBadge(String(o.index || oIdx + 1), 52, themeColors));
            const hNode = createText(String(o.outcomeTitle || `Scenario ${oIdx + 1}`), 25, "Bold", themeColors.titleColor);
            hNode.resize(cardW - 134, 38);
            hNode.textAutoResize = "HEIGHT";
            topRow.appendChild(hNode);
            card.appendChild(topRow);
            (o.recommendations || []).forEach((rec) => {
              const rStr = typeof rec === 'string' ? rec : rec?.text || '';
              if (!rStr) return;
              const rn = createText(`• ${rStr}`, 20, "Regular", themeColors.descColor);
              rn.lineHeight = { value: 29, unit: "PIXELS" };
              rn.resize(cardW - 64, 30);
              rn.textAutoResize = "HEIGHT";
              card.appendChild(rn);
            });
            grid.appendChild(card);
          });
          return;
        }

        // 10. Metrics / KPI Grids / 3 Metrics Portrait
        const isMetricsLayout =
          lid === 'traction-metrics' ||
          lid === 'kpi-metrics-highlight' ||
          lid === 'three-metrics-portrait' ||
          slide.chartData?.type === 'metrics' ||
          (Array.isArray(slide.metrics) && slide.metrics.length > 0);

        if (isMetricsLayout) {
          const metrics = resolveSlideMetrics(slide, 12);

          if (lid === 'three-metrics-portrait' && hasImage) {
            setHorizontalSlideContainer(container, 52, 100, 52);
            const leftCol = makeAutoFrame({
              direction: "VERTICAL",
              w: 1040,
              h: 200,
              primarySizing: "AUTO",
              counterSizing: "FIXED",
              spacing: 20,
            });
            container.appendChild(leftCol);

            addHeaderSection(leftCol, themeColors, {
              tag: getCleanTag(slide.tag, themeColors.kind === 'case' ? 'CLINICAL METRICS' : 'TRACTION'),
              title: cleanTitle,
              copy,
              width: 1040,
              showTag: true,
              titleSize: 44,
              subSize: 23,
              descSize: 19,
            });
            metrics.slice(0, 3).forEach((m, mIdx) => {
              const card = makeAutoFrame({
                direction: "HORIZONTAL",
                w: 1040,
                h: 156,
                primarySizing: "FIXED",
                counterSizing: "AUTO",
                counterAlign: "CENTER",
                spacing: 24,
                padX: 28,
                padY: 22,
              });
              card.cornerRadius = 20;
              card.fills = [{ type: 'SOLID', color: themeColors.cardBgColor }];
              card.strokes = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
              card.strokeWeight = 1.75;

              const statText = createText(String(m.primaryStat || `#${mIdx + 1}`), 42, "Bold", themeColors.accentColor);
              statText.resize(195, 52);
              statText.textAutoResize = "HEIGHT";
              card.appendChild(statText);
              const colW = m.secondaryPercentage ? 500 : 695;
              const col = makeAutoFrame({
                direction: "VERTICAL",
                w: colW,
                h: 80,
                primarySizing: "AUTO",
                counterSizing: "FIXED",
                spacing: 6,
              });
              const ml = createText(String(m.label || ''), 24, "Bold", themeColors.titleColor);
              ml.resize(colW, 32);
              ml.textAutoResize = "HEIGHT";
              col.appendChild(ml);
              if (m.description) {
                const md = createText(String(m.description), 19, "Regular", themeColors.descColor);
                md.resize(colW, 30);
                md.textAutoResize = "HEIGHT";
                col.appendChild(md);
              }
              card.appendChild(col);
              if (m.secondaryPercentage) {
                const delta = makeAutoFrame({
                  direction: "HORIZONTAL",
                  primarySizing: "AUTO",
                  counterSizing: "AUTO",
                  padX: 18,
                  padY: 8,
                });
                delta.cornerRadius = 999;
                delta.fills = [{ type: 'SOLID', color: themeColors.deltaBgColor }];
                delta.appendChild(createText(String(m.secondaryPercentage), 18, "Bold", themeColors.deltaTextColor));
                card.appendChild(delta);
              }
              leftCol.appendChild(card);
            });

            const imgRect = figma.createRectangle();
            imgRect.resize(620, 740);
            imgRect.cornerRadius = 24;
            container.appendChild(imgRect);
            renderImage(imgRect, validImgBytes, themeColors);
            return;
          }

          addHeaderSection(container, themeColors, {
            tag: getCleanTag(slide.tag, themeColors.kind === 'case' ? 'CLINICAL METRICS' : themeColors.kind === 'client' ? 'METRICS' : 'TRACTION'),
            title: cleanTitle,
            copy,
            width: 1720,
            showTag: true,
          });
          const count = metrics.length || 1;
          const cols = count === 1 ? 1 : count === 2 || count === 4 ? 2 : 3;
          const cardW = Math.floor((1720 - (cols - 1) * 28) / cols);
          const grid = makeAutoFrame({
            direction: "HORIZONTAL",
            w: 1720,
            h: 200,
            primarySizing: "FIXED",
            counterSizing: "AUTO",
            spacing: 28,
            counterSpacing: 26,
            wrap: true,
          });
          container.appendChild(grid);

          metrics.forEach((m, mIdx) => {
            const card = createStyledCard(cardW, 280, themeColors, 34, true);
            const statNode = createText(String(m.primaryStat || `#${mIdx + 1}`), count > 3 ? 52 : 66, "Bold", themeColors.accentColor);
            card.appendChild(statNode);
            if (m.secondaryPercentage) {
              const delta = makeAutoFrame({
                direction: "HORIZONTAL",
                primarySizing: "AUTO",
                counterSizing: "AUTO",
                padX: 18,
                padY: 8,
              });
              delta.cornerRadius = 999;
              delta.fills = [{ type: 'SOLID', color: themeColors.deltaBgColor }];
              delta.appendChild(createText(String(m.secondaryPercentage), 18, "Bold", themeColors.deltaTextColor));
              card.appendChild(delta);
            }
            const lbl = createText(String(m.label || ''), 27, "Bold", themeColors.titleColor);
            lbl.resize(cardW - 68, 38);
            lbl.textAutoResize = "HEIGHT";
            card.appendChild(lbl);
            if (m.description) {
              const d = createText(String(m.description), 21, "Regular", themeColors.descColor);
              d.lineHeight = { value: 30, unit: "PIXELS" };
              d.resize(cardW - 68, 40);
              d.textAutoResize = "HEIGHT";
              card.appendChild(d);
            }
            grid.appendChild(card);
          });
          return;
        }

        // 11. Single Big Number / Percentage Highlight
        if (lid === 'single-percentage-highlight' || lid === 'big-number-highlight' || Boolean(slide.percentage) || (Boolean(slide.number) && !lid.includes('timing'))) {
          container.counterAxisAlignItems = "CENTER";
          if (addSectionHeaders) {
            container.appendChild(createTagPill(getCleanTag(slide.tag, themeColors.kind === 'case' ? 'CLINICAL BENCHMARK' : 'KEY METRIC'), themeColors));
          }
          container.appendChild(createText(String(slide.percentage || slide.number || '88.5%'), 136, "Bold", themeColors.accentColor, "CENTER"));
          container.appendChild(createText(String(slide.label || 'KEY OUTCOME').toUpperCase(), 30, "Bold", themeColors.titleColor, "CENTER"));
          const t = createText(cleanTitle, 52, "Bold", themeColors.titleColor, "CENTER");
          t.resize(1380, 70);
          t.textAutoResize = "HEIGHT";
          container.appendChild(t);
          [copy.subtitle, copy.description, copy.body].filter(Boolean).forEach((line) => {
            const d = createText(line, 25, "Regular", themeColors.descColor, "CENTER");
            d.lineHeight = { value: 36, unit: "PIXELS" };
            d.resize(1240, 50);
            d.textAutoResize = "HEIGHT";
            container.appendChild(d);
          });
          return;
        }

        // 12. Bar Chart / Expected Growth
        if (lid === 'expected-growth' || lid === 'bar-chart-statistics' || slide.chartData?.type === 'vertical-bar' || slide.chart?.bars) {
          const bars = slide.chartData?.bars || slide.chart?.bars || [
            { period: '2024', value: 1.2 },
            { period: '2025', value: 3.5 },
            { period: '2026', value: 7.8 },
            { period: '2027', value: 15.0 },
            { period: '2028', value: 28.5 },
          ];
          const maxVal = Math.max(...bars.map((b) => Number(b.value) || 0), 1);
          addHeaderSection(container, themeColors, {
            tag: getCleanTag(slide.tag, themeColors.kind === 'case' ? 'STATISTICS' : 'GROWTH'),
            title: cleanTitle,
            copy,
            width: 1720,
            showTag: true,
          });
          const chartBox = makeAutoFrame({
            direction: "HORIZONTAL",
            w: 1720,
            h: 500,
            primarySizing: "FIXED",
            counterSizing: "FIXED",
            primaryAlign: "SPACE_BETWEEN",
            counterAlign: "MAX",
            padX: 60,
            padY: 44,
          });
          chartBox.cornerRadius = 24;
          chartBox.fills = [{ type: 'SOLID', color: themeColors.cardBgColor }];
          chartBox.strokes = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
          chartBox.strokeWeight = 1.75;
          container.appendChild(chartBox);

          const slotW = Math.floor((1600 - Math.max(bars.length - 1, 0) * 28) / Math.max(bars.length, 1));
          bars.forEach((b) => {
            const col = makeAutoFrame({
              direction: "VERTICAL",
              w: slotW,
              h: 410,
              primarySizing: "FIXED",
              counterSizing: "FIXED",
              primaryAlign: "MAX",
              counterAlign: "CENTER",
              spacing: 14,
            });
            const val = Number(b.value) || 0;
            col.appendChild(createText(String(val), 22, "Bold", themeColors.descColor, "CENTER"));
            const barRect = figma.createRectangle();
            barRect.resize(Math.min(180, slotW), Math.max(40, Math.round((val / maxVal) * 300)));
            barRect.cornerRadius = 12;
            barRect.fills = [{ type: 'SOLID', color: themeColors.accentColor }];
            col.appendChild(barRect);
            col.appendChild(createText(String(b.period || b.label || ''), 22, "Bold", themeColors.titleColor, "CENTER"));
            chartBox.appendChild(col);
          });
          return;
        }

        // 13. Investment Pie / Allocation Cards
        if (lid === 'investment-pie-chart' || slide.chartData?.type === 'pie' || (Array.isArray(slide.slices) && slide.slices.length > 0)) {
          const slices = slide.slices || slide.chartData?.slices || [
            { label: 'Engineering', percentage: 50, amount: '$2.5M' },
            { label: 'Growth', percentage: 30, amount: '$1.5M' },
            { label: 'Operations', percentage: 20, amount: '$1.0M' },
          ];
          addHeaderSection(container, themeColors, {
            tag: getCleanTag(slide.tag, 'INVESTMENT'),
            title: cleanTitle,
            copy,
            width: 1720,
            showTag: true,
          });
          const cardW = Math.floor((1720 - (slices.length - 1) * 28) / slices.length);
          const row = makeAutoFrame({
            direction: "HORIZONTAL",
            w: 1720,
            h: 200,
            primarySizing: "FIXED",
            counterSizing: "AUTO",
            spacing: 28,
          });
          container.appendChild(row);
          slices.forEach((s) => {
            const card = createStyledCard(cardW, 300, themeColors, 36, true);
            card.appendChild(createText(`${s.percentage}%`, 68, "Bold", themeColors.accentColor));
            const sl = createText(String(s.label || ''), 28, "Bold", themeColors.titleColor);
            sl.resize(cardW - 72, 40);
            sl.textAutoResize = "HEIGHT";
            card.appendChild(sl);
            if (s.amount) card.appendChild(createText(String(s.amount), 24, "Regular", themeColors.descColor));
            row.appendChild(card);
          });
          return;
        }

        // 14. Roadmap / Timing / Milestones
        if (
          lid === 'timing-roadmap' ||
          lid === 'milestones-timeline' ||
          lid === 'roadmap-infographic' ||
          slide.diagramData?.type === 'roadmap' ||
          (Array.isArray(slide.milestones) && slide.milestones.length > 0)
        ) {
          const milestones = slide.milestones || slide.diagramData?.milestones || [];
          addHeaderSection(container, themeColors, {
            tag: getCleanTag(slide.tag, themeColors.kind === 'case' ? 'CLINICAL TIMELINE' : themeColors.kind === 'client' ? 'ROADMAP' : 'TIMING'),
            title: cleanTitle,
            copy,
            width: 1720,
            showTag: true,
          });
          const cols = Math.min(Math.max(milestones.length, 1), 5);
          const cardW = Math.floor((1720 - (cols - 1) * 24) / cols);
          const grid = makeAutoFrame({
            direction: "HORIZONTAL",
            w: 1720,
            h: 200,
            primarySizing: "FIXED",
            counterSizing: "AUTO",
            spacing: 24,
            counterSpacing: 22,
            wrap: true,
          });
          container.appendChild(grid);
          milestones.forEach((m, mIdx) => {
            const card = createStyledCard(cardW, 320, themeColors, 28, true);
            card.appendChild(createText(m.timeframe || `Phase ${mIdx + 1}`, 22, "Bold", themeColors.accentColor));
            const mTitle = createText(m.title || '', 26, "Bold", themeColors.titleColor);
            mTitle.resize(cardW - 56, 36);
            mTitle.textAutoResize = "HEIGHT";
            card.appendChild(mTitle);
            if (m.description) {
              const mDesc = createText(m.description, 20, "Regular", themeColors.descColor);
              mDesc.lineHeight = { value: 29, unit: "PIXELS" };
              mDesc.resize(cardW - 56, 40);
              mDesc.textAutoResize = "HEIGHT";
              card.appendChild(mDesc);
            }
            grid.appendChild(card);
          });
          return;
        }

        // 15. SWOT / 4-Quadrant / 6-Card Grids / Multi-Column / Comparison / Process Cards
        const isQuad =
          lid === 'swot-analysis' ||
          lid === 'four-quadrant-discussion' ||
          lid === 'four-ideas-grid' ||
          (Array.isArray(slide.quadrants) && slide.quadrants.length > 0);
        const isSixGrid = lid === 'six-card-conclusion-grid' || lid === 'six-ideas-grid';
        const isMultiCol =
          lid === 'two-column-overview' ||
          lid === 'three-column-case-overview' ||
          lid === 'three-ideas-grid' ||
          layout === 'two-column' ||
          layout === 'three-column' ||
          layout === 'comparison' ||
          (layout === 'process' && !hasImage);

        if (isQuad || isSixGrid || isMultiCol) {
          addHeaderSection(container, themeColors, {
            tag: getCleanTag(
              slide.tag,
              lid === 'swot-analysis'
                ? 'SWOT'
                : isSixGrid
                ? 'CONCLUSIONS'
                : layout === 'comparison'
                ? 'COMPARISON'
                : layout === 'process'
                ? 'PROCESS'
                : 'OVERVIEW'
            ),
            title: cleanTitle,
            copy,
            width: 1720,
            showTag: true,
          });

          const cardsData: Array<{ badge: string; heading: string; detail: string }> = isQuad
            ? (Array.isArray(slide.quadrants) && slide.quadrants.length > 0
                ? slide.quadrants.map((q, i) => ({
                    badge: q.letter || `0${i + 1}`,
                    heading: String(q.label || '').toUpperCase(),
                    detail: String(q.description || ''),
                  }))
                : rawBullets.map((b, i) => {
                    const p = parseCardItem(b);
                    return { badge: `0${i + 1}`, heading: p.title, detail: p.detail };
                  }))
            : (rawBullets.length > 0 ? rawBullets : ['Pillar 01', 'Pillar 02', 'Pillar 03']).map((b, i) => {
                const p = parseCardItem(b);
                return {
                  badge: layout === 'comparison' ? '✓' : isSixGrid ? String(i + 1) : `0${i + 1}`,
                  heading: p.title,
                  detail: p.detail,
                };
              });

          const defaultCols = lid === 'two-column-overview' || layout === 'two-column' || layout === 'comparison' ? 2 : 3;
          const cols = isSixGrid || cardsData.length > 4 ? 3 : isQuad ? 2 : cardsData.length >= 3 ? Math.min(cardsData.length, 3) : defaultCols;
          const cardW = Math.floor((1720 - (cols - 1) * 26) / cols);

          const grid = makeAutoFrame({
            direction: "HORIZONTAL",
            w: 1720,
            h: 200,
            primarySizing: "FIXED",
            counterSizing: "AUTO",
            spacing: 26,
            counterSpacing: 24,
            wrap: true,
          });
          container.appendChild(grid);

          cardsData.forEach((c) => {
            const card = createStyledCard(cardW, 240, themeColors, 34, true);
            const topRow = makeAutoFrame({
              direction: "HORIZONTAL",
              w: cardW - 68,
              h: 58,
              primarySizing: "FIXED",
              counterSizing: "AUTO",
              counterAlign: "CENTER",
              spacing: 18,
            });
            topRow.appendChild(createCircleBadge(c.badge, 54, themeColors));
            const hNode = createText(c.heading, 26, "Bold", themeColors.titleColor);
            hNode.resize(cardW - 140, 38);
            hNode.textAutoResize = "HEIGHT";
            topRow.appendChild(hNode);
            card.appendChild(topRow);
            if (c.detail) {
              const dNode = createText(c.detail, 21, "Regular", themeColors.descColor);
              dNode.lineHeight = { value: 30, unit: "PIXELS" };
              dNode.resize(cardW - 68, 40);
              dNode.textAutoResize = "HEIGHT";
              card.appendChild(dNode);
            }
            grid.appendChild(card);
          });
          return;
        }

        // 16. Centered Title-Only Slide
        if (layout === 'title-only' && !hasImage) {
          container.counterAxisAlignItems = "CENTER";
          if (getCleanTag(slide.tag) && addSectionHeaders) {
            container.appendChild(createTagPill(getCleanTag(slide.tag), themeColors));
          }
          const t = createText(cleanTitle || 'Presentation Slide', 68, "Bold", themeColors.titleColor, "CENTER");
          t.resize(1400, 90);
          t.textAutoResize = "HEIGHT";
          container.appendChild(t);
          [copy.subtitle, copy.description, copy.body].filter(Boolean).forEach((line, i) => {
            const ln = createText(line, i === 0 && copy.subtitle ? 32 : 25, i === 0 && copy.subtitle ? "Bold" : "Regular", i === 0 && copy.subtitle ? themeColors.subtitleColor : themeColors.descColor, "CENTER");
            ln.lineHeight = { value: 36, unit: "PIXELS" };
            ln.resize(1240, 50);
            ln.textAutoResize = "HEIGHT";
            container.appendChild(ln);
          });
          return;
        }

        // 17. Split Visual Layout (Image Right / Image Left / Photo Showcase / Process+Image / List+Image)
        const isImageLeft = layout === 'image-left';
        const wantsVisualPane = hasImage || ['title-image', 'image-right', 'image-left', 'photo-showcase'].includes(layout) || lid === 'photo-showcase';

        if (wantsVisualPane) {
          setHorizontalSlideContainer(container, 56, 100, 52);

          const totalCopyLen = cleanTitle.length + copy.subtitle.length + copy.description.length + copy.body.length;
          const bulletCount = rawBullets.length;
          const veryDense = totalCopyLen > 540 || bulletCount > 4;
          const dense = totalCopyLen > 340 || bulletCount > 3;

          const titleSize = veryDense ? 38 : dense ? 42 : 48;
          const subSize = veryDense ? 20 : dense ? 22 : 24;
          const descSize = veryDense ? 17 : dense ? 18 : 20;
          const pillTextSize = veryDense ? 17 : dense ? 18 : 20;
          const pillPadY = veryDense ? 11 : dense ? 12 : 14;
          const colSpacing = veryDense ? 12 : dense ? 15 : 18;

          const textCol = makeAutoFrame({
            direction: "VERTICAL",
            w: 900,
            h: 200,
            primarySizing: "AUTO",
            counterSizing: "FIXED",
            primaryAlign: "MIN",
            spacing: colSpacing,
          });

          addHeaderSection(textCol, themeColors, {
            tag: getCleanTag(slide.tag, layout === 'process' ? 'PROCESS' : layout === 'list' ? 'HIGHLIGHTS' : 'OVERVIEW'),
            title: cleanTitle,
            copy,
            width: 900,
            showTag: !(themeColors.kind === 'client' && (lid === 'one-column-list' || lid === 'photo-showcase')),
            titleSize,
            subSize,
            descSize,
          });

          rawBullets.forEach((b) => {
            const p = parseCardItem(b);
            const pill = makeAutoFrame({
              direction: "HORIZONTAL",
              w: 900,
              h: 60,
              primarySizing: "FIXED",
              counterSizing: "AUTO",
              counterAlign: "CENTER",
              spacing: 16,
              padX: 22,
              padY: pillPadY,
            });
            pill.cornerRadius = 14;
            pill.fills = [{ type: 'SOLID', color: themeColors.cardBgColor }];
            pill.strokes = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
            pill.strokeWeight = 1.5;
            const dot = figma.createEllipse();
            dot.resize(14, 14);
            dot.fills = [{ type: 'SOLID', color: themeColors.accentColor }];
            pill.appendChild(dot);
            const txtStr = p.detail ? `${p.title}: ${p.detail}` : p.title;
            const lbl = createText(txtStr, pillTextSize, "Bold", themeColors.titleColor);
            lbl.lineHeight = { value: Math.round(pillTextSize * 1.35), unit: "PIXELS" };
            lbl.resize(820, 28);
            lbl.textAutoResize = "HEIGHT";
            pill.appendChild(lbl);
            textCol.appendChild(pill);
          });

          let visualNode: SceneNode;
          if (hasImage) {
            const imgRect = figma.createRectangle();
            imgRect.name = "Slide Visual";
            imgRect.resize(760, 540);
            imgRect.cornerRadius = 24;
            renderImage(imgRect, validImgBytes, themeColors);
            visualNode = imgRect;
          } else {
            visualNode = drawFigmaVisualMockup(760, 520, themeColors);
          }

          if (isImageLeft) {
            container.appendChild(visualNode);
            container.appendChild(textCol);
          } else {
            container.appendChild(textCol);
            container.appendChild(visualNode);
          }
        } else {
          // 18. One-Column List / List (No Image)
          setHorizontalSlideContainer(container, 56, 100, 52);

          const leftCol = makeAutoFrame({
            direction: "VERTICAL",
            w: 820,
            h: 200,
            primarySizing: "AUTO",
            counterSizing: "FIXED",
            primaryAlign: "MIN",
            spacing: 22,
          });
          addHeaderSection(leftCol, themeColors, {
            tag: getCleanTag(slide.tag, 'HIGHLIGHTS'),
            title: cleanTitle,
            copy,
            width: 820,
            showTag: !(themeColors.kind === 'client' && lid === 'one-column-list'),
          });
          container.appendChild(leftCol);

          const rightCol = makeAutoFrame({
            direction: "VERTICAL",
            w: 840,
            h: 200,
            primarySizing: "AUTO",
            counterSizing: "FIXED",
            primaryAlign: "CENTER",
            spacing: 20,
          });
          container.appendChild(rightCol);

          (rawBullets.length > 0 ? rawBullets : ['Highlight 1', 'Highlight 2', 'Highlight 3']).forEach((b) => {
            const p = parseCardItem(b);
            const card = createStyledCard(840, 120, themeColors, 28, true);
            const top = makeAutoFrame({
              direction: "HORIZONTAL",
              w: 784,
              h: 36,
              primarySizing: "FIXED",
              counterSizing: "AUTO",
              counterAlign: "CENTER",
              spacing: 14,
            });
            const dot = figma.createEllipse();
            dot.resize(16, 16);
            dot.fills = [{ type: 'SOLID', color: themeColors.accentColor }];
            top.appendChild(dot);
            const ptNode = createText(p.title, 25, "Bold", themeColors.titleColor);
            ptNode.resize(750, 34);
            ptNode.textAutoResize = "HEIGHT";
            top.appendChild(ptNode);
            card.appendChild(top);
            if (p.detail) {
              const d = createText(p.detail, 20, "Regular", themeColors.descColor);
              d.lineHeight = { value: 29, unit: "PIXELS" };
              d.resize(784, 32);
              d.textAutoResize = "HEIGHT";
              card.appendChild(d);
            }
            rightCol.appendChild(card);
          });
        }
      }

      function drawCoverCard(
        parentFrame: FrameNode,
        title: string,
        subtitle: string,
        tag: string,
        themeColors: ThemeColors,
        description?: string,
        points?: string[]
      ) {
        const isThankYou = tag === 'THANK YOU' || title.toLowerCase().includes('thank');
        const coverFrame = makeAutoFrame({
          name: isThankYou ? "Thank You Content" : "Cover Content",
          direction: "VERTICAL",
          w: 1920,
          h: 1080,
          primarySizing: "FIXED",
          counterSizing: "FIXED",
          primaryAlign: "CENTER",
          counterAlign: "CENTER",
          spacing: 28,
          padX: 180,
        });
        parentFrame.appendChild(coverFrame);

        if (tag && tag.trim() !== "" && tag.toUpperCase() !== 'SLIDE' && tag.toUpperCase() !== 'COVER' && addSectionHeaders) {
          coverFrame.appendChild(createTagPill(tag.toUpperCase(), themeColors));
        }

        const titleText = createText(title || "Presentation Title", 84, "Bold", themeColors.coverTitleColor, "CENTER");
        titleText.resize(1480, 110);
        titleText.textAutoResize = "HEIGHT";
        coverFrame.appendChild(titleText);

        if (subtitle) {
          const subText = createText(subtitle, 34, "Bold", themeColors.subtitleColor, "CENTER");
          subText.resize(1300, 52);
          subText.textAutoResize = "HEIGHT";
          coverFrame.appendChild(subText);
        }

        if (description) {
          const descText = createText(description, 25, "Regular", themeColors.descColor, "CENTER");
          descText.lineHeight = { value: 36, unit: "PIXELS" };
          descText.resize(1240, 60);
          descText.textAutoResize = "HEIGHT";
          coverFrame.appendChild(descText);
        }

        if (isThankYou && points && points.length > 0) {
          const cardsRow = makeAutoFrame({
            name: "Next Steps Cards",
            direction: "HORIZONTAL",
            w: 1400,
            h: 120,
            primarySizing: "FIXED",
            counterSizing: "AUTO",
            primaryAlign: "CENTER",
            counterAlign: "CENTER",
            spacing: 24,
          });
          points.slice(0, 3).forEach((pt, pIdx) => {
            const card = createStyledCard(420, 120, themeColors, 24, true);
            card.name = `Next Step ${pIdx + 1}`;
            const ptText = createText(pt, 20, "Medium", themeColors.descColor);
            ptText.resize(372, 40);
            ptText.textAutoResize = "HEIGHT";
            card.appendChild(ptText);
            cardsRow.appendChild(card);
          });
          coverFrame.appendChild(cardsRow);
        }
      }

      function drawScreenCard(
        parentFrame: FrameNode,
        title: string | undefined,
        description: string | undefined,
        tag: string | undefined,
        imageBytes: Uint8Array | number[] | null | undefined,
        x: number,
        y: number,
        w: number,
        h: number,
        themeColors: ThemeColors,
        slideLayout?: string,
        subtitle?: string,
        points?: Array<string | Record<string, unknown>>
      ) {
        const isGridCard = h < 600;
        const isTwoCard = w < 1000 && h > 600;
        const validBytes = extractImageBytes(imageBytes);
        const hasImage = Boolean(validBytes);
        const padding = isGridCard ? 32 : isTwoCard ? 44 : 60;
        const tagFontSize = isGridCard ? 12 : isTwoCard ? 14 : 18;
        const titleFontSize = isGridCard ? 20 : isTwoCard ? 26 : 36;
        const descFontSize = isGridCard ? 13 : hasImage ? 14 : isTwoCard ? 16 : 20;

        const cardFrame = figma.createFrame();
        cardFrame.name = "Content Card";
        cardFrame.x = x;
        cardFrame.y = y;
        cardFrame.fills = [];
        cardFrame.layoutMode = "VERTICAL";
        cardFrame.paddingLeft = padding;
        cardFrame.paddingRight = padding;
        cardFrame.paddingTop = padding;
        cardFrame.paddingBottom = padding;
        cardFrame.itemSpacing = isGridCard ? 12 : isTwoCard ? 16 : 24;
        cardFrame.primaryAxisSizingMode = "FIXED";
        cardFrame.counterAxisSizingMode = "FIXED";
        cardFrame.resize(w, h);
        parentFrame.appendChild(cardFrame);

        if (tag && tag.trim() !== "" && tag.toUpperCase() !== 'SLIDE' && tag.toUpperCase() !== 'COVER' && addSectionHeaders) {
          const tagNode = createText(tag.toUpperCase(), tagFontSize, "Bold", themeColors.accentColor);
          tagNode.layoutAlign = "STRETCH";
          cardFrame.appendChild(tagNode);
        }

        const titleNode = createText(title || "", titleFontSize, "Bold", themeColors.titleColor);
        titleNode.layoutAlign = "STRETCH";
        titleNode.textAutoResize = "HEIGHT";
        cardFrame.appendChild(titleNode);

        if (subtitle && subtitle.trim() !== '') {
          const subNode = createText(subtitle.trim(), Math.round(descFontSize * 1.05), "Medium", themeColors.subtitleColor);
          subNode.layoutAlign = "STRETCH";
          subNode.textAutoResize = "HEIGHT";
          cardFrame.appendChild(subNode);
        }

        const pointLines = Array.isArray(points) && points.length > 0
          ? points.map((p) => {
              const parsed = parseCardItem(p);
              return parsed.detail ? `• ${parsed.title}: ${parsed.detail}` : `• ${parsed.title}`;
            }).filter(Boolean).join('\n')
          : '';
        const fullText = [description || '', pointLines].filter((v) => v && v.trim()).join('\n\n');

        if (hasImage) {
          const bodyRow = figma.createFrame();
          bodyRow.name = "Body Row";
          bodyRow.fills = [];
          bodyRow.layoutMode = "HORIZONTAL";
          bodyRow.layoutAlign = "STRETCH";
          bodyRow.primaryAxisSizingMode = "FIXED";
          bodyRow.counterAxisSizingMode = "FIXED";
          bodyRow.layoutGrow = 1;
          bodyRow.itemSpacing = isGridCard ? 20 : isTwoCard ? 28 : 36;
          cardFrame.appendChild(bodyRow);

          const descNode = createText(fullText, descFontSize, "Regular", themeColors.descColor);
          descNode.layoutGrow = 1;
          descNode.textAutoResize = "HEIGHT";

          const availableWidth = w - padding * 2;
          const gap = isGridCard ? 20 : isTwoCard ? 28 : 36;
          const imgPercent = isGridCard ? 0.45 : isTwoCard ? 0.4 : 0.43;
          const imgWidth = Math.floor((availableWidth - gap) * imgPercent);

          const imgNode = figma.createRectangle();
          imgNode.name = "Image";
          imgNode.resize(imgWidth, Math.max(180, Math.round(h * 0.44)));
          imgNode.layoutAlign = "STRETCH";
          imgNode.cornerRadius = 16;

          if (slideLayout === 'image-left') {
            bodyRow.appendChild(imgNode);
            bodyRow.appendChild(descNode);
          } else {
            bodyRow.appendChild(descNode);
            bodyRow.appendChild(imgNode);
          }
          renderImage(imgNode, validBytes, themeColors);
        } else {
          const descNode = createText(fullText, descFontSize, "Regular", themeColors.descColor);
          descNode.layoutAlign = "STRETCH";
          descNode.layoutGrow = 1;
          descNode.textAutoResize = "HEIGHT";
          cardFrame.appendChild(descNode);
        }
      }

      const groupedContent: SlideData[][] = [];
      if (activeLayout === 'two') {
        for (let i = 0; i < normalizedSlides.length; i += 2) {
          groupedContent.push(normalizedSlides.slice(i, i + 2));
        }
      } else if (activeLayout === 'grid') {
        for (let i = 0; i < normalizedSlides.length; i += 4) {
          groupedContent.push(normalizedSlides.slice(i, i + 4));
        }
      } else {
        for (let i = 0; i < normalizedSlides.length; i++) {
          groupedContent.push([normalizedSlides[i]]);
        }
      }

      let xOffset = 0;
      const yOffset = getNextYOffset();
      const createdFrames: FrameNode[] = [];

      for (let slideIdx = 0; slideIdx < groupedContent.length; slideIdx++) {
        const group = groupedContent[slideIdx];
        const primarySlide = group[0];
        const kind = detectFigmaTemplateKind(primarySlide, normalizedSlides, presentationType);
        activeFontTriple =
          kind === 'default' ? await resolveSlideFontTriple(primarySlide.fontFamily) : baseFontTriple;
        const themeColors = resolveFigmaThemeColors(
          kind,
          theme,
          uiMode,
          designMatch,
          primarySlide.backgroundColor || ''
        );

        const frame = figma.createFrame();
        frame.name = primarySlide.title || primarySlide.type || `Slide ${slideIdx + 1}`;
        frame.resize(1920, 1080);
        frame.x = xOffset;
        frame.y = yOffset;
        xOffset += 2020;
        frame.fills = [{ type: 'SOLID', color: themeColors.bgColor }];
        figma.currentPage.appendChild(frame);
        createdFrames.push(frame);

        applyDecorativeAccents(frame, themeColors);

        if (activeLayout === 'two') {
          const screen1 = group[0];
          const screen2 = group[1];
          const divider = figma.createRectangle();
          divider.name = "Center Divider (V)";
          divider.x = 960;
          divider.y = 80;
          divider.resize(2, 920);
          divider.fills = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
          frame.appendChild(divider);

          drawScreenCard(frame, screen1.type, screen1.desc, screen1.tag, screen1.imageBytes, 0, 0, 960, 1080, themeColors, screen1.layout, screen1.subtitle, extractRichBullets(screen1));
          if (screen2) {
            const s2Kind = detectFigmaTemplateKind(screen2, normalizedSlides, presentationType);
            activeFontTriple = s2Kind === 'default' ? await resolveSlideFontTriple(screen2.fontFamily) : baseFontTriple;
            drawScreenCard(frame, screen2.type, screen2.desc, screen2.tag, screen2.imageBytes, 960, 0, 960, 1080, themeColors, screen2.layout, screen2.subtitle, extractRichBullets(screen2));
          } else {
            drawScreenCard(frame, "Placeholder Screen", "Add another screen in setup.", "EMPTY", null, 960, 0, 960, 1080, themeColors);
          }
        } else if (activeLayout === 'grid') {
          const w = 960;
          const h = 540;
          const vDivider = figma.createRectangle();
          vDivider.name = "Grid Divider (V)";
          vDivider.x = 960;
          vDivider.y = 80;
          vDivider.resize(2, 920);
          vDivider.fills = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
          frame.appendChild(vDivider);

          const hDivider = figma.createRectangle();
          hDivider.name = "Grid Divider (H)";
          hDivider.x = 80;
          hDivider.y = 540;
          hDivider.resize(1760, 2);
          hDivider.fills = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
          frame.appendChild(hDivider);

          for (let gIdx = 0; gIdx < 4; gIdx++) {
            const screen = group[gIdx];
            const row = Math.floor(gIdx / 2);
            const col = gIdx % 2;
            const x = col * w;
            const y = row * h;
            if (screen) {
              const sKind = detectFigmaTemplateKind(screen, normalizedSlides, presentationType);
              activeFontTriple = sKind === 'default' ? await resolveSlideFontTriple(screen.fontFamily) : baseFontTriple;
              drawScreenCard(frame, screen.type, screen.desc, screen.tag, screen.imageBytes, x, y, w, h, themeColors, screen.layout, screen.subtitle, extractRichBullets(screen));
            } else {
              drawScreenCard(frame, `Grid Slot ${gIdx + 1}`, "Add more screen frames.", "EMPTY", null, x, y, w, h, themeColors);
            }
          }
        } else {
          buildSingleSlideContent(frame, primarySlide, themeColors);
        }

        if (addPageNumbers) {
          activeFontTriple = kind === 'default' ? await resolveSlideFontTriple(primarySlide.fontFamily) : baseFontTriple;
          const pageNumNode = createText(String(slideIdx + 1), 22, "Medium", themeColors.descColor, "RIGHT");
          pageNumNode.x = 1800;
          pageNumNode.y = 992;
          pageNumNode.resize(60, 28);
          frame.appendChild(pageNumNode);
        }
      }

      figma.viewport.scrollAndZoomIntoView(createdFrames);
      figma.notify("Presentation deck generated successfully!");
    })();
  } else if (msg.type === 'close') {
    figma.closePlugin();
  } else if (msg.type === 'notify') {
    figma.notify(msg.message || "");
  } else if (msg.type === 'request-selection' || msg.type === 'request-selection-for-generate') {
    sendSelectionToUI();
  } else if (msg.type === 'request-figma-colors') {
    sendFigmaColorsToUI();
  } else if (msg.type === 'request-figma-fonts') {
    sendFigmaFontsToUI();
  } else if (msg.type === 'select-page-frames') {
    const pageFrames = figma.currentPage.children.filter(isEligibleScreenNode);
    if (pageFrames.length > 0) {
      figma.currentPage.selection = pageFrames;
      figma.viewport.scrollAndZoomIntoView(pageFrames);
      figma.notify(`Selected ${pageFrames.length} frame(s) from current page`);
    } else {
      figma.notify("No top-level frames found on this page.");
    }
    sendSelectionToUI();
  } else if (msg.type === 'focus-frame') {
    if (msg.frameId) {
      const node = figma.getNodeById(msg.frameId);
      if (node && "x" in node) {
        figma.viewport.scrollAndZoomIntoView([node as SceneNode]);
        figma.currentPage.selection = [node as SceneNode];
      }
    }
  }
};

// Helper: Check if a node has an Image fill
function hasImageFill(node: SceneNode): boolean {
  if ("fills" in node && Array.isArray(node.fills)) {
    return (node.fills as ReadonlyArray<Paint>).some(p => p.type === "IMAGE");
  }
  return false;
}

// Helper: Check if a node contains an image fill either directly or in child layers
function containsImageNode(node: SceneNode): boolean {
  if (hasImageFill(node)) return true;
  if ("children" in node) {
    for (const child of (node as ChildrenMixin).children) {
      if (hasImageFill(child) || (child.type === "RECTANGLE" && hasImageFill(child))) {
        return true;
      }
    }
  }
  return false;
}

// Helper: Check if a node is eligible as a presentation slide screen/frame
function isEligibleScreenNode(node: SceneNode): boolean {
  if (node.type === "FRAME" || node.type === "COMPONENT" || node.type === "INSTANCE") {
    return true;
  }
  if (node.type === "RECTANGLE" && (hasImageFill(node) || (node.width > 200 && node.height > 200))) {
    return true;
  }
  if (node.type === "GROUP") {
    return true;
  }
  return false;
}

// Helper: Collect all screen and image nodes from selection (resolving deep clicks to parent frames)
function getFramesFromSelection(): SceneNode[] {
  const selectedNodes = figma.currentPage.selection;
  const result: SceneNode[] = [];
  const visitedIds = new Set<string>();

  for (const node of selectedNodes) {
    // 1. Frame, Component, or Component Instance
    if (node.type === "FRAME" || node.type === "COMPONENT" || node.type === "INSTANCE") {
      if (!visitedIds.has(node.id)) {
        visitedIds.add(node.id);
        result.push(node);
      }
      continue;
    }

    // 2. Section node: collect its top-level frames/images
    if (node.type === "SECTION") {
      for (const child of node.children) {
        if (isEligibleScreenNode(child) && !visitedIds.has(child.id)) {
          visitedIds.add(child.id);
          result.push(child);
        }
      }
      continue;
    }

    // 3. Group node
    if (node.type === "GROUP") {
      if (!visitedIds.has(node.id)) {
        visitedIds.add(node.id);
        result.push(node);
      }
      continue;
    }

    // 4. Rectangle (e.g. pasted image, image fill, or mockup)
    if (node.type === "RECTANGLE") {
      // Check if it's nested inside a parent Frame/Component
      let topFrame: SceneNode | null = null;
      let curr = node.parent;
      while (curr && curr.type !== "PAGE") {
        if (curr.type === "FRAME" || curr.type === "COMPONENT" || curr.type === "INSTANCE" || curr.type === "SECTION") {
          topFrame = curr as SceneNode;
        }
        curr = curr.parent;
      }

      const target = topFrame || node;
      if (!visitedIds.has(target.id)) {
        visitedIds.add(target.id);
        result.push(target);
      }
      continue;
    }

    // 5. Deep-clicked inner layer (e.g. text or vector inside a frame): walk up to top frame
    let topParent: SceneNode | null = null;
    let p = node.parent;
    while (p && p.type !== "PAGE") {
      if (p.type === "FRAME" || p.type === "COMPONENT" || p.type === "INSTANCE") {
        topParent = p as SceneNode;
      }
      p = p.parent;
    }

    if (topParent && !visitedIds.has(topParent.id)) {
      visitedIds.add(topParent.id);
      result.push(topParent);
    }
  }

  return result;
}

// Helper: Extract text snippets from up to 25 words of child text layers
function extractTextSnippet(node: SceneNode, maxWords = 25): string {
  const words: string[] = [];
  function walk(n: SceneNode) {
    if (words.length >= maxWords) return;
    if (n.type === "TEXT") {
      const chars = (n as TextNode).characters ? (n as TextNode).characters.trim() : "";
      if (chars && chars.length > 1) {
        // Automatically filter out lorem ipsum or dummy text
        if (!/lorem\s+ipsum|dolor\s+sit|consectetur|adipiscing/i.test(chars)) {
          const parts = chars.split(/\s+/).filter(Boolean);
          for (const p of parts) {
            if (words.length < maxWords && !words.includes(p)) words.push(p);
          }
        }
      }
    }
    if ("children" in n) {
      for (const child of (n as ChildrenMixin).children) {
        walk(child);
      }
    }
  }
  walk(node);
  return words.join(' ');
}

// Listen for selection changes to update the UI with current selected frames
async function sendSelectionToUI() {
  const frames = getFramesFromSelection();

  // 1. Immediately send basic metadata for instantaneous UI response (<1ms)
  const basicFrames = frames.map(f => {
    const isImage = hasImageFill(f) || containsImageNode(f);
    const textSnippet = extractTextSnippet(f, 25);
    const isGenericName = !f.name || /^(image|img|rectangle|rect|frame|group|grp|vector|layer|screen|untitled)(\s*[-_]?\s*\d+)?$/i.test(f.name.trim());
    const displayName = !isGenericName
      ? f.name
      : (isImage ? 'Visual Screen' : 'Canvas Screen');

    return {
      id: f.id,
      name: f.name || "Untitled Screen",
      displayName,
      width: Math.round(f.width),
      height: Math.round(f.height),
      isImage,
      textSnippet,
      thumbnail: "",
    };
  });

  figma.ui.postMessage({
    type: 'selection-change',
    count: frames.length,
    frames: basicFrames
  });

  // 2. Export preview thumbnails in parallel for visual cards in the UI
  if (frames.length > 0) {
    try {
      const enriched = await Promise.all(
        frames.slice(0, 10).map(async (f, idx) => {
          let thumbnail = "";
          try {
            const bytes = await (f as ExportMixin).exportAsync({
              format: 'PNG',
              constraint: { type: 'WIDTH', value: 640 }
            });
            thumbnail = `data:image/png;base64,${figma.base64Encode(bytes)}`;
          } catch (e) {
            console.warn(`[code.ts] Thumbnail export failed for ${f.name}:`, e);
          }
          return {
            ...basicFrames[idx],
            thumbnail
          };
        })
      );

      figma.ui.postMessage({
        type: 'selection-change',
        count: frames.length,
        frames: enriched
      });
    } catch (err) {
      // ignore thumbnail error
    }
  }
}

async function sendFigmaColorsToUI() {
  const seen = new Set<string>();
  const colors: Array<{ name: string; hex: string; source: 'figma' | 'figma-style' }> = [];

  const sanitizeColorName = (rawName: string, hex: string): string => {
    const clean = String(rawName || '').trim();
    if (!clean || /[\r\n]/.test(clean)) return hex;
    const leaf = clean.includes('/') ? clean.split('/').pop()?.trim() || clean : clean;
    if (leaf.length > 24 || leaf.split(/\s+/).length > 3) return hex;
    return leaf;
  };

  const pushHex = (name: string, hex: string, source: 'figma' | 'figma-style') => {
    const norm = normalizeHexColor(hex);
    if (!norm || seen.has(norm)) return;
    seen.add(norm);
    colors.push({ name: sanitizeColorName(name, norm), hex: norm, source });
  };

  try {
    if (typeof figma.getLocalPaintStylesAsync === 'function') {
      const paintStyles = await figma.getLocalPaintStylesAsync();
      for (const style of paintStyles) {
        const solid = style.paints.find((p): p is SolidPaint => p.type === 'SOLID' && p.visible !== false);
        if (solid) {
          pushHex(style.name, rgbToHex(solid.color), 'figma-style');
        }
      }
    }
  } catch {
    // ignore style access errors
  }

  try {
    if (figma.variables && typeof figma.variables.getLocalVariablesAsync === 'function') {
      const colorVars = await figma.variables.getLocalVariablesAsync('COLOR');
      for (const v of colorVars) {
        const values = Object.values(v.valuesByMode);
        for (const val of values) {
          if (val && typeof val === 'object' && 'r' in val && 'g' in val && 'b' in val) {
            pushHex(v.name, rgbToHex(val as RGB), 'figma-style');
            break;
          }
        }
      }
    }
  } catch {
    // ignore variable access errors
  }

  try {
    const sampleNodes: SceneNode[] = [];
    if (figma.currentPage && Array.isArray(figma.currentPage.selection)) {
      sampleNodes.push(...figma.currentPage.selection.slice(0, 20));
    }
    if (figma.currentPage && Array.isArray(figma.currentPage.children)) {
      sampleNodes.push(...figma.currentPage.children.slice(0, 25));
    }
    for (const node of sampleNodes) {
      if ('fills' in node && Array.isArray(node.fills)) {
        const solid = (node.fills as ReadonlyArray<Paint>).find(
          (p): p is SolidPaint => p.type === 'SOLID' && p.visible !== false
        );
        if (solid) {
          const hex = rgbToHex(solid.color);
          pushHex(hex, hex, 'figma');
        }
      }
    }
  } catch {
    // ignore node fill sampling errors
  }

  figma.ui.postMessage({
    type: 'figma-colors',
    colors,
  });
}

async function sendFigmaFontsToUI() {
  const seen = new Set<string>();
  const fonts: Array<{ name: string; source: 'figma' | 'figma-style' }> = [];

  const pushFont = (family: string | undefined, source: 'figma' | 'figma-style') => {
    const clean = String(family || '').trim();
    if (!clean || /[\r\n]/.test(clean) || clean.length > 36) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    fonts.push({ name: clean, source });
  };

  try {
    if (typeof figma.getLocalTextStylesAsync === 'function') {
      const textStyles = await figma.getLocalTextStylesAsync();
      for (const st of textStyles) {
        if (st.fontName && st.fontName.family) {
          pushFont(st.fontName.family, 'figma-style');
        }
      }
    }
  } catch {
    // ignore text style errors
  }

  try {
    const walkText = (node: SceneNode, depth: number) => {
      if (depth > 3 || fonts.length >= 16) return;
      if (node.type === 'TEXT') {
        const fn = (node as TextNode).fontName;
        if (fn !== figma.mixed && fn && fn.family) {
          pushFont(fn.family, 'figma');
        }
      } else if ('children' in node) {
        for (const ch of (node as ChildrenMixin).children.slice(0, 15)) {
          walkText(ch, depth + 1);
        }
      }
    };
    if (figma.currentPage && Array.isArray(figma.currentPage.children)) {
      for (const n of figma.currentPage.children.slice(0, 15)) {
        walkText(n, 0);
      }
    }
  } catch {
    // ignore node font scan errors
  }

  figma.ui.postMessage({
    type: 'figma-fonts',
    fonts,
  });
}

figma.on("selectionchange", sendSelectionToUI);

// Trigger initial selection and document styles send a bit after UI is ready
setTimeout(sendSelectionToUI, 300);
setTimeout(sendFigmaColorsToUI, 350);
setTimeout(sendFigmaFontsToUI, 380);
setTimeout(sendSelectionToUI, 1000);
