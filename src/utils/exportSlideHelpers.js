/**
 * Shared pure helpers for matching exported slides (PPTX / PDF / PNG)
 * to the exact template palette, layout, and card structures shown in SlideCanvas.
 */
import { DEFAULT_SLIDE_IMAGE, DEFAULT_SLIDE_IMAGES } from '../data/defaultSlideImages.js';

export { DEFAULT_SLIDE_IMAGE };

export const DEFAULT_GENERATE_SLIDES = 4;
export const MAX_GENERATE_SLIDES = 8;
export const ALLOWED_GENERATE_SLIDE_COUNTS = [4, 6, 8];
export const MAX_DOCUMENT_BYTES = 1024 * 1024; // 1MB

/**
 * Returns the UTF-8 byte length of a string.
 */
export function getUtf8ByteLength(text) {
  if (!text || typeof text !== 'string') return 0;
  let bytes = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code <= 0x7f) {
      bytes += 1;
    } else if (code <= 0x7ff) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      bytes += 4;
      i += 1;
    } else {
      bytes += 3;
    }
  }
  return bytes;
}

/**
 * Validates a selected file for type and the 1MB frontend upload cap.
 */
export function validateDocumentFile(file) {
  if (!file) return { valid: false, error: 'No file selected.' };
  const ext = (String(file.name || '').split('.').pop() || '').toLowerCase();
  const mime = String(file.type || '');
  const isPdf = ext === 'pdf' || mime === 'application/pdf';
  const isDocx = ext === 'docx' || mime.includes('wordprocessingml') || mime.includes('docx');
  const isText = ext === 'txt' || ext === 'md';

  if (!isPdf && !isDocx && !isText) {
    return {
      valid: false,
      error: 'Please upload a Word (.docx), PDF (.pdf), or text document.',
    };
  }
  if (Number(file.size) > MAX_DOCUMENT_BYTES) {
    return {
      valid: false,
      error: 'File exceeds the 1MB limit. Please upload a file up to 1MB.',
    };
  }
  return { valid: true, isPdf, isDocx, isText };
}

/**
 * Truncates text so its UTF-8 byte length stays within maxBytes.
 */
export function truncateTextToMaxBytes(text, maxBytes = MAX_DOCUMENT_BYTES) {
  if (!text || typeof text !== 'string') return '';
  if (getUtf8ByteLength(text) <= maxBytes) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (getUtf8ByteLength(text.slice(0, mid)) <= maxBytes) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return text.slice(0, lo);
}

/**
 * Clamps and snaps requested deck generation size to the supported discrete options [4, 6, 8]
 * so state never diverges from the options rendered in CreateTab's dropdown.
 */
export function clampGenerateSlideCount(value, fallback = DEFAULT_GENERATE_SLIDES) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  const clamped = Math.max(4, Math.min(MAX_GENERATE_SLIDES, Math.round(num)));
  if (ALLOWED_GENERATE_SLIDE_COUNTS.includes(clamped)) return clamped;
  return ALLOWED_GENERATE_SLIDE_COUNTS.find((c) => c >= clamped) || MAX_GENERATE_SLIDES;
}

export const CURATED_SLIDE_PHOTOS = DEFAULT_SLIDE_IMAGES;

export function getCuratedSlidePhoto(seedText = '') {
  const str = String(seedText || 'slideflow');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return CURATED_SLIDE_PHOTOS[Math.abs(hash) % CURATED_SLIDE_PHOTOS.length];
}

export function detectImageMimeType(bytes) {
  if (!bytes || bytes.length < 4) return 'application/octet-stream';
  // PNG: 89 50 4E 47
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  // GIF: GIF8
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return 'image/gif';
  }
  // WEBP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  // SVG text check
  try {
    const head = new globalThis.TextDecoder().decode(bytes.subarray(0, 64)).trimStart().toLowerCase();
    if (head.startsWith('<svg') || head.startsWith('<?xml')) {
      return 'image/svg+xml';
    }
  } catch {
    // ignore decode error
  }
  return 'application/octet-stream';
}

export function isPresetTemplateDeck(slides = []) {
  if (!Array.isArray(slides) || slides.length === 0) return false;
  return slides.some(
    (s) =>
      Boolean(s?.isTemplatePresentation) ||
      Boolean(s?.templateId && s.templateId !== 'default') ||
      s?.mockupClass === 'magenta-navy' ||
      s?.mockupClass === 'clinical-bg' ||
      s?.mockupClass === 'client-review-bg'
  );
}

export function detectTemplateKind(slide, allSlides = [], presentationType = '') {
  // Align strictly with SlideCanvas.jsx per-slide template identification:
  // only treat deck/slide as a custom template when templateId != 'default' or isTemplatePresentation is true.
  const isTemplateSlide =
    Boolean(slide?.isTemplatePresentation) ||
    Boolean(slide?.templateId && slide?.templateId !== 'default');

  const deckHasTemplate = allSlides.some(
    (s) => Boolean(s?.isTemplatePresentation) || Boolean(s?.templateId && s?.templateId !== 'default')
  );

  if (!isTemplateSlide && !deckHasTemplate) {
    return 'default';
  }

  const candidates = [
    slide?.templateId,
    slide?.template,
    ...allSlides.map((s) => s?.templateId || s?.template).filter((v) => v && v !== 'default'),
    isTemplateSlide || deckHasTemplate ? presentationType : '',
  ]
    .filter(Boolean)
    .map((v) => String(v).toLowerCase());

  const joined = candidates.join(' ');
  if (joined.includes('case') || joined.includes('clinical')) return 'case';
  if (joined.includes('client') || joined.includes('review')) return 'client';
  if (joined.includes('pitch') || joined.includes('freesia')) return 'pitch';
  return 'default';
}

export const DESIGN_MATCH_COLORS = [
  { name: 'Primary', hex: '#8B5CF6' },
  { name: 'Surface', hex: '#1E1642' },
  { name: 'Lavender', hex: '#DDD6FE' },
  { name: 'Deep Indigo', hex: '#19123E' },
  { name: 'Royal Purple', hex: '#251A5C' },
  { name: 'Obsidian', hex: '#141126' },
  { name: 'Midnight Navy', hex: '#0F172A' },
  { name: 'Charcoal', hex: '#18181B' },
  { name: 'Deep Teal', hex: '#09363C' },
  { name: 'Cobalt Blue', hex: '#1E3A8A' },
  { name: 'Forest Green', hex: '#064E3B' },
  { name: 'Plum Berry', hex: '#4A1D4B' },
  { name: 'Burgundy', hex: '#4C0519' },
  { name: 'Ocean Teal', hex: '#0F766E' },
  { name: 'Pure White', hex: '#FFFFFF' },
  { name: 'Soft Lavender', hex: '#FAF9FF' },
  { name: 'Warm Cream', hex: '#FCFBF9' },
  { name: 'Cool Slate', hex: '#F1F5F9' },
  { name: 'Ice Mint', hex: '#F0FDF9' },
  { name: 'Rose Blush', hex: '#FFF5F8' },
  { name: 'Sky Tint', hex: '#EFF6FF' },
  { name: 'Soft Lilac', hex: '#C6BFEA' },
  { name: 'Warm Sand', hex: '#FEFCE8' },
];

export const DESIGN_MATCH_FONTS = [
  {
    name: 'Inter',
    category: 'Sans',
    description: 'Clean UI & product',
    cssFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    pptxFace: 'Inter',
    figmaFamily: 'Inter',
    googleFamily: 'Inter:wght@400;500;600;700;800',
  },
  {
    name: 'Poppins',
    category: 'Sans',
    description: 'Friendly geometric',
    cssFamily: "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
    pptxFace: 'Poppins',
    figmaFamily: 'Poppins',
    googleFamily: 'Poppins:wght@400;500;600;700;800',
  },
  {
    name: 'DM Sans',
    category: 'Sans',
    description: 'Crisp minimalist',
    cssFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    pptxFace: 'DM Sans',
    figmaFamily: 'DM Sans',
    googleFamily: 'DM+Sans:wght@400;500;600;700',
  },
  {
    name: 'Outfit',
    category: 'Sans',
    description: 'Modern studio',
    cssFamily: "'Outfit', -apple-system, BlinkMacSystemFont, sans-serif",
    pptxFace: 'Outfit',
    figmaFamily: 'Outfit',
    googleFamily: 'Outfit:wght@400;500;600;700;800',
  },
  {
    name: 'Roboto',
    category: 'Sans',
    description: 'Neutral readable',
    cssFamily: "'Roboto', -apple-system, BlinkMacSystemFont, sans-serif",
    pptxFace: 'Roboto',
    figmaFamily: 'Roboto',
    googleFamily: 'Roboto:wght@400;500;700',
  },
  {
    name: 'Arial',
    category: 'Sans',
    description: 'Universal PowerPoint & web',
    cssFamily: "'Arial', Helvetica, sans-serif",
    pptxFace: 'Arial',
    figmaFamily: 'Arial',
    isSystem: true,
  },
  {
    name: 'Trebuchet MS',
    category: 'Sans',
    description: 'Clean Office presentation',
    cssFamily: "'Trebuchet MS', 'Segoe UI', sans-serif",
    pptxFace: 'Trebuchet MS',
    figmaFamily: 'Trebuchet MS',
    isSystem: true,
  },
  {
    name: 'Montserrat',
    category: 'Display',
    description: 'Bold geometric',
    cssFamily: "'Montserrat', -apple-system, BlinkMacSystemFont, sans-serif",
    pptxFace: 'Montserrat',
    figmaFamily: 'Montserrat',
    googleFamily: 'Montserrat:wght@400;500;600;700;800',
  },
  {
    name: 'Space Grotesk',
    category: 'Display',
    description: 'Futuristic tech',
    cssFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif",
    pptxFace: 'Space Grotesk',
    figmaFamily: 'Space Grotesk',
    googleFamily: 'Space+Grotesk:wght@400;500;600;700',
  },
  {
    name: 'Playfair Display',
    category: 'Serif',
    description: 'Luxury editorial',
    cssFamily: "'Playfair Display', Georgia, serif",
    pptxFace: 'Playfair Display',
    figmaFamily: 'Playfair Display',
    googleFamily: 'Playfair+Display:wght@400;600;700;800',
  },
  {
    name: 'Merriweather',
    category: 'Serif',
    description: 'Executive editorial',
    cssFamily: "'Merriweather', Georgia, serif",
    pptxFace: 'Merriweather',
    figmaFamily: 'Merriweather',
    googleFamily: 'Merriweather:wght@400;700',
  },
  {
    name: 'Lora',
    category: 'Serif',
    description: 'Warm classic',
    cssFamily: "'Lora', Georgia, serif",
    pptxFace: 'Lora',
    figmaFamily: 'Lora',
    googleFamily: 'Lora:wght@400;600;700',
  },
  {
    name: 'Georgia',
    category: 'Serif',
    description: 'Classic timeless',
    cssFamily: "Georgia, 'Times New Roman', serif",
    pptxFace: 'Georgia',
    figmaFamily: 'Georgia',
    isSystem: true,
  },
  {
    name: 'Times New Roman',
    category: 'Serif',
    description: 'Traditional universal',
    cssFamily: "'Times New Roman', Georgia, serif",
    pptxFace: 'Times New Roman',
    figmaFamily: 'Times New Roman',
    isSystem: true,
  },
  {
    name: 'JetBrains Mono',
    category: 'Mono',
    description: 'Technical & data',
    cssFamily: "'JetBrains Mono', 'Courier New', monospace",
    pptxFace: 'JetBrains Mono',
    figmaFamily: 'JetBrains Mono',
    googleFamily: 'JetBrains+Mono:wght@400;500;700',
  },
  {
    name: 'Space Mono',
    category: 'Mono',
    description: 'Developer deck',
    cssFamily: "'Space Mono', 'Courier New', monospace",
    pptxFace: 'Space Mono',
    figmaFamily: 'Space Mono',
    googleFamily: 'Space+Mono:wght@400;700',
  },
  {
    name: 'Courier New',
    category: 'Mono',
    description: 'Universal monospace',
    cssFamily: "'Courier New', Courier, monospace",
    pptxFace: 'Courier New',
    figmaFamily: 'Courier New',
    isSystem: true,
  },
];

const SYSTEM_FONT_NAMES = new Set([
  'arial',
  'helvetica',
  'georgia',
  'times new roman',
  'times',
  'courier new',
  'courier',
  'trebuchet ms',
  'verdana',
  'segoe ui',
  'calibri',
  'cambria',
  'tahoma',
  'impact',
  'system-ui',
]);

const DEFAULT_SLIDE_GOOGLE_FAMILY = 'Plus+Jakarta+Sans:wght@400;500;600;700;800';

export function normalizeFontName(fontName) {
  if (!fontName || typeof fontName !== 'string') return '';
  const clean = fontName.trim();
  if (!clean || clean.toLowerCase() === 'default') return '';
  return clean;
}

export function resolveFontOption(fontName) {
  const clean = normalizeFontName(fontName);
  if (!clean) return null;
  const preset = DESIGN_MATCH_FONTS.find((f) => f.name.toLowerCase() === clean.toLowerCase());
  if (preset) return preset;
  const safeName = clean.replace(/["']/g, '');
  return {
    name: clean,
    category: 'Figma',
    description: 'Document font',
    cssFamily: `'${safeName}', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif`,
    pptxFace: safeName,
    figmaFamily: safeName,
    isSystem: SYSTEM_FONT_NAMES.has(safeName.toLowerCase()),
  };
}

/**
 * Returns the Google Fonts CSS2 URL for a slide's selected font, or '' for OS-built-in fonts.
 */
export function getGoogleFontCssUrl(fontName) {
  const clean = normalizeFontName(fontName);
  if (!clean || clean.toLowerCase() === 'plus jakarta sans') {
    return `https://fonts.googleapis.com/css2?family=${DEFAULT_SLIDE_GOOGLE_FAMILY}&display=swap`;
  }
  const opt = resolveFontOption(clean);
  if (!opt || opt.isSystem || SYSTEM_FONT_NAMES.has(clean.toLowerCase())) {
    return '';
  }
  if (opt.googleFamily) {
    return `https://fonts.googleapis.com/css2?family=${opt.googleFamily}&display=swap`;
  }
  const encoded = encodeURIComponent(opt.figmaFamily || clean).replace(/%20/g, '+');
  return `https://fonts.googleapis.com/css2?family=${encoded}:wght@400;700&display=swap`;
}

export function mergeAvailableFonts(figmaFonts = []) {
  const seen = new Set();
  const merged = [];

  const pushFont = (item, fallbackSource) => {
    const rawName = typeof item === 'string' ? item : item?.name;
    const clean = normalizeFontName(rawName);
    if (!clean || /[\r\n]/.test(clean) || clean.length > 36) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);

    const preset = DESIGN_MATCH_FONTS.find((f) => f.name.toLowerCase() === key);
    if (preset) {
      merged.push({
        ...preset,
        source: item?.source === 'figma-style' ? 'figma' : fallbackSource,
      });
      return;
    }

    const safeName = clean.replace(/["']/g, '');
    merged.push({
      name: clean,
      category: item?.category || 'Sans',
      description: item?.description || 'Figma font',
      cssFamily: `'${safeName}', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif`,
      pptxFace: safeName,
      figmaFamily: safeName,
      source: fallbackSource,
    });
  };

  if (Array.isArray(figmaFonts)) {
    figmaFonts
      .filter((f) => f?.source === 'figma-style')
      .forEach((f) => pushFont(f, 'figma'));
  }
  DESIGN_MATCH_FONTS.forEach((f) => pushFont(f, 'preset'));
  if (Array.isArray(figmaFonts)) {
    figmaFonts.forEach((f) => pushFont(f, 'figma'));
  }

  return merged;
}

export function normalizeHexColor(hex) {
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

export function hsvToHex(h = 0, s = 100, v = 100) {
  const sn = Math.max(0, Math.min(100, Number(s) || 0)) / 100;
  const vn = Math.max(0, Math.min(100, Number(v) || 0)) / 100;
  const c = vn * sn;
  const hh = ((((Number(h) || 0) % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const m = vn - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 1) {
    r = c;
    g = x;
  } else if (hh < 2) {
    r = x;
    g = c;
  } else if (hh < 3) {
    g = c;
    b = x;
  } else if (hh < 4) {
    g = x;
    b = c;
  } else if (hh < 5) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  const toHex = (n) =>
    Math.max(0, Math.min(255, Math.round((n + m) * 255)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToHsv(hex) {
  const norm = normalizeHexColor(hex) || '#8B5CF6';
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  if (h < 0) h += 360;
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  return { h, s, v };
}

export function getHexLuminance(hex) {
  const norm = normalizeHexColor(hex);
  if (!norm) return 0;
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export function isHexColorDark(hex) {
  return getHexLuminance(hex) < 0.58;
}

export function mixHexColors(hexA, hexB, weightB = 0.5) {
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
  return channels.join('');
}

function sanitizeColorLabel(rawName, hex) {
  const clean = String(rawName || '').trim();
  if (!clean || /[\r\n]/.test(clean) || clean.length > 24 || clean.split(/\s+/).length > 3) {
    return hex;
  }
  return clean;
}

export function mergeAvailableColors(figmaColors = []) {
  const seen = new Set();
  const merged = [];

  const pushColor = (item, source) => {
    const hex = normalizeHexColor(item?.hex);
    if (!hex || seen.has(hex)) return;
    seen.add(hex);
    merged.push({
      name: sanitizeColorLabel(item?.name, hex),
      hex,
      source,
    });
  };

  if (Array.isArray(figmaColors)) {
    figmaColors
      .filter((c) => c?.source === 'figma-style')
      .forEach((c) => pushColor(c, 'figma'));
  }
  DESIGN_MATCH_COLORS.forEach((c) => pushColor(c, 'preset'));
  if (Array.isArray(figmaColors)) {
    figmaColors.forEach((c) => pushColor(c, 'figma'));
  }

  return merged;
}

export function resolveExportPalette(
  kind = 'default',
  theme = 'auto',
  uiMode = 'dark',
  customBackgroundColor = ''
) {
  const customBgHex = kind === 'default' ? normalizeHexColor(customBackgroundColor) : '';
  if (customBgHex) {
    const cleanBg = customBgHex.slice(1);
    const dark = isHexColorDark(customBgHex);
    const lum = getHexLuminance(customBgHex);

    if (dark) {
      const card =
        lum > 0.28 ? mixHexColors(cleanBg, '111827', 0.22) : mixHexColors(cleanBg, 'FFFFFF', 0.12);
      const cardBorder = mixHexColors(cleanBg, 'FFFFFF', 0.26);
      const tagBg = mixHexColors(cleanBg, 'FFFFFF', 0.18);
      return {
        kind: 'default',
        isDark: true,
        isMinimal: false,
        hasCustomBg: true,
        background: cleanBg,
        backgroundEnd: cleanBg,
        card,
        cardBorder,
        title: 'FFFFFF',
        coverTitle: 'FFFFFF',
        subtitle: 'E5E7EB',
        accentSubtitle: 'F3F4F6',
        body: 'F3F4F6',
        accent: 'FFFFFF',
        accentSecondary: mixHexColors(cleanBg, 'FFFFFF', 0.65),
        tagBg,
        tagText: 'FFFFFF',
        badgeBg: mixHexColors(cleanBg, 'FFFFFF', 0.24),
        badgeText: 'FFFFFF',
        pillBg: card,
        pillBorder: cardBorder,
        pillText: 'FFFFFF',
        deltaBg: '1D484B',
        deltaBorder: '2A7463',
        deltaText: '6EE7B7',
      };
    }

    const card = cleanBg === 'FFFFFF' ? 'F8FAFC' : 'FFFFFF';
    const cardBorder = mixHexColors(cleanBg, '0F172A', 0.14);
    const tagBg = mixHexColors(cleanBg, '0F172A', 0.08);
    return {
      kind: 'default',
      isDark: false,
      isMinimal: false,
      hasCustomBg: true,
      background: cleanBg,
      backgroundEnd: cleanBg,
      card,
      cardBorder,
      title: '111827',
      coverTitle: '111827',
      subtitle: '4B5563',
      accentSubtitle: '1E293B',
      body: '374151',
      accent: '1E293B',
      accentSecondary: '475569',
      tagBg,
      tagText: '1E293B',
      badgeBg: '1E293B',
      badgeText: 'FFFFFF',
      pillBg: card,
      pillBorder: cardBorder,
      pillText: '111827',
      deltaBg: 'EBFDF4',
      deltaBorder: 'A7F3D0',
      deltaText: '047857',
    };
  }

  const isDark = theme === 'dark' || (theme === 'auto' && uiMode === 'dark');
  const isMinimal = theme === 'minimal';
  const isClientDark = theme === 'dark' || theme === 'violet-indigo-dark';

  if (kind === 'pitch') {
    return isDark
      ? {
          kind,
          isDark: true,
          isMinimal,
          background: '09363C',
          backgroundEnd: '072A2F',
          card: '0D3B40',
          cardBorder: '5E3352',
          title: 'FFFFFF',
          coverTitle: 'FFFFFF',
          subtitle: 'DFB9CB',
          accentSubtitle: 'FFCEE1',
          body: 'F8DFE9',
          accent: 'F52572',
          accentSecondary: 'FA66BD',
          tagBg: 'F52572',
          tagText: 'FFFFFF',
          badgeBg: 'F52572',
          badgeText: 'FFFFFF',
          pillBg: '0D3B40',
          pillBorder: '5E3352',
          pillText: 'FFCEE1',
          deltaBg: '154A46',
          deltaBorder: '237664',
          deltaText: '6EE7B7',
        }
      : {
          kind,
          isDark: false,
          isMinimal,
          background: isMinimal ? 'FFF9FB' : 'FFF5F8',
          backgroundEnd: isMinimal ? 'FFF9FB' : 'FFE4EE',
          card: 'FFFFFF',
          cardBorder: 'FCC9DC',
          title: '09363C',
          coverTitle: '09363C',
          subtitle: '5B6B6E',
          accentSubtitle: 'F52572',
          body: '334B4F',
          accent: 'F52572',
          accentSecondary: 'FA66BD',
          tagBg: 'F52572',
          tagText: 'FFFFFF',
          badgeBg: 'F52572',
          badgeText: 'FFFFFF',
          pillBg: 'FFFFFF',
          pillBorder: 'FCC9DC',
          pillText: '09363C',
          deltaBg: 'EBFDF4',
          deltaBorder: 'A7F3D0',
          deltaText: '047857',
        };
  }

  if (kind === 'case') {
    return isDark
      ? {
          kind,
          isDark: true,
          isMinimal,
          background: '0F172A',
          backgroundEnd: '0B1221',
          card: '1E293B',
          cardBorder: '17545D',
          title: 'F1F5F9',
          coverTitle: 'FFFFFF',
          subtitle: 'CBD5E1',
          accentSubtitle: '5EEAD4',
          body: 'CBD5E1',
          accent: '0D9488',
          accentSecondary: '90C4E1',
          tagBg: '0D9488',
          tagText: 'FFFFFF',
          badgeBg: '0D9488',
          badgeText: 'FFFFFF',
          pillBg: '1E293B',
          pillBorder: '17545D',
          pillText: '99F6E4',
          deltaBg: '174641',
          deltaBorder: '22745D',
          deltaText: '6EE7B7',
        }
      : {
          kind,
          isDark: false,
          isMinimal,
          background: isMinimal ? 'F8FAFC' : 'F0FDF9',
          backgroundEnd: isMinimal ? 'F8FAFC' : 'F0F9FF',
          card: 'FFFFFF',
          cardBorder: isMinimal ? 'E2E8F0' : 'C7E1F0',
          title: '1E293B',
          coverTitle: '0D9488',
          subtitle: '64748B',
          accentSubtitle: '0D9488',
          body: '475569',
          accent: '0D9488',
          accentSecondary: '90C4E1',
          tagBg: '0D9488',
          tagText: 'FFFFFF',
          badgeBg: '0D9488',
          badgeText: 'FFFFFF',
          pillBg: 'FFFFFF',
          pillBorder: 'C7E1F0',
          pillText: '1E293B',
          deltaBg: 'EBFDF4',
          deltaBorder: 'A7F3D0',
          deltaText: '047857',
        };
  }

  if (kind === 'client') {
    return isClientDark
      ? {
          kind,
          isDark: true,
          isMinimal,
          background: '1E1B4B',
          backgroundEnd: '1E1B4B',
          card: '2D2862',
          cardBorder: '6A6498',
          title: 'FFFFFF',
          coverTitle: 'FFFFFF',
          subtitle: 'DDD6FE',
          accentSubtitle: 'DDD6FE',
          body: 'DDD6FE',
          accent: 'C6BFEA',
          accentSecondary: 'A694FF',
          tagBg: 'C6BFEA',
          tagText: '1E1B4B',
          badgeBg: 'C6BFEA',
          badgeText: '1E1B4B',
          pillBg: '2D2862',
          pillBorder: '6A6498',
          pillText: 'F3F0FF',
          deltaBg: '1D474D',
          deltaBorder: '2B756D',
          deltaText: '6EE7B7',
        }
      : {
          kind,
          isDark: false,
          isMinimal,
          background: 'C6BFEA',
          backgroundEnd: 'C6BFEA',
          card: 'FFFFFF',
          cardBorder: 'C7C6D2',
          title: '1E1B4B',
          coverTitle: '1E1B4B',
          subtitle: '434343',
          accentSubtitle: '1E1B4B',
          body: '434343',
          accent: '1E1B4B',
          accentSecondary: 'A694FF',
          tagBg: '1E1B4B',
          tagText: 'FFFFFF',
          badgeBg: 'A694FF',
          badgeText: '1E1B4B',
          pillBg: 'FFFFFF',
          pillBorder: 'C7C6D2',
          pillText: '1E1B4B',
          deltaBg: 'E8E2FE',
          deltaBorder: 'C7C4DF',
          deltaText: '1E1B4B',
        };
  }

  if (isDark) {
    return {
      kind: 'default',
      isDark: true,
      isMinimal,
      background: '251A5C',
      backgroundEnd: '4C1D95',
      card: '3B3170',
      cardBorder: '574E87',
      title: 'FFFFFF',
      coverTitle: 'FFFFFF',
      subtitle: 'C9BCEF',
      accentSubtitle: 'C4B5FD',
      body: 'E9D5FF',
      accent: '8B5CF6',
      accentSecondary: '6366F1',
      tagBg: '423775',
      tagText: 'E9D5FF',
      badgeBg: '7C3AED',
      badgeText: 'FFFFFF',
      pillBg: '3B3170',
      pillBorder: '574E87',
      pillText: 'F5F3FF',
      deltaBg: '1D484B',
      deltaBorder: '2A7463',
      deltaText: '6EE7B7',
    };
  }

  if (isMinimal) {
    return {
      kind: 'default',
      isDark: false,
      isMinimal: true,
      background: 'FCFBF9',
      backgroundEnd: 'FCFBF9',
      card: 'FFFFFF',
      cardBorder: 'DDD6FE',
      title: '111827',
      coverTitle: '111827',
      subtitle: '4B5563',
      accentSubtitle: '6D28D9',
      body: '4B5563',
      accent: '7C3AED',
      accentSecondary: '8B5CF6',
      tagBg: 'EDE9FE',
      tagText: '7C3AED',
      badgeBg: '7C3AED',
      badgeText: 'FFFFFF',
      pillBg: 'FFFFFF',
      pillBorder: 'EDE9FE',
      pillText: '4C1D95',
      deltaBg: 'EBFDF4',
      deltaBorder: 'A7F3D0',
      deltaText: '047857',
    };
  }

  return {
    kind: 'default',
    isDark: false,
    isMinimal: false,
    background: 'F7F4FF',
    backgroundEnd: 'EDE9FE',
    card: 'FFFFFF',
    cardBorder: 'DDD6FE',
    title: '111827',
    coverTitle: '111827',
    subtitle: '4B5563',
    accentSubtitle: '6D28D9',
    body: '374151',
    accent: '7C3AED',
    accentSecondary: 'A78BFA',
    tagBg: 'EDE9FE',
    tagText: '7C3AED',
    badgeBg: '7C3AED',
    badgeText: 'FFFFFF',
    pillBg: 'FFFFFF',
    pillBorder: 'EDE9FE',
    pillText: '4C1D95',
    deltaBg: 'EBFDF4',
    deltaBorder: 'A7F3D0',
    deltaText: '047857',
  };
}

function normCompareText(val) {
  return String(val || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function extractSlideCopy(slide = {}) {
  const rawSub = String(slide.subtitle || '').trim();
  const rawDesc = String(slide.description || '').trim();
  const rawBody = String(slide.body || '').trim();
  const caption = String(slide.caption || '').trim();
  const questionPrompt = String(slide.questionPrompt || '').trim();

  const seen = new Set();
  const pushUnique = (text) => {
    const key = normCompareText(text);
    if (!key || seen.has(key)) return '';
    seen.add(key);
    return text;
  };

  const subtitle = pushUnique(rawSub);
  const description = pushUnique(rawDesc);
  const body = pushUnique(rawBody);

  return { subtitle, description, body, caption, questionPrompt };
}

export function extractRichItems(slide = {}, fallback = []) {
  const candidateLists = [
    slide.components,
    slide.pillars,
    slide.plans,
    slide.subsections,
    slide.cards,
    slide.columns,
    slide.sections,
    slide.points,
    slide.keypoints,
    slide.keyPoints,
    slide.bullets,
    slide.content?.items,
  ].filter((arr) => Array.isArray(arr) && arr.length > 0);

  if (candidateLists.length === 0) return fallback;

  // Prefer arrays with richer structured objects or longer total content
  let best = candidateLists[0];
  let bestScore = -1;
  for (const list of candidateLists) {
    const hasObjects = list.some((x) => x && typeof x === 'object');
    const charLen = list.reduce((sum, x) => sum + JSON.stringify(x || '').length, 0);
    const score = list.length * 100 + (hasObjects ? 500 : 0) + Math.min(charLen, 2000);
    if (score > bestScore) {
      best = list;
      bestScore = score;
    }
  }
  return best;
}

export function parseCardPoint(pt) {
  if (!pt) return { title: '', detail: '' };
  if (typeof pt === 'object') {
    const bulletsDetail = Array.isArray(pt.bullets) ? pt.bullets.filter(Boolean).join(' • ') : '';
    const featuresList = Array.isArray(pt.features) ? pt.features.filter(Boolean) : [];
    const priceTag = pt.price ? `${pt.price}${pt.billingCycle || ''}` : '';
    const planDetail =
      priceTag || featuresList.length > 0
        ? [priceTag, ...featuresList].filter(Boolean).join(' • ')
        : '';
    return {
      title: pt.title || pt.label || pt.name || pt.heading || pt.subheading || pt.tierName || '',
      detail: pt.description || pt.detail || pt.text || pt.body || bulletsDetail || planDetail || '',
    };
  }
  const str = String(pt).trim();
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

export function normalizeSlideMetrics(slide, maxCount = null) {
  const explicitEmpty = Array.isArray(slide?.metrics) && slide.metrics.length === 0;
  if (explicitEmpty) return [];

  const limitSlice = (arr) => (maxCount && maxCount > 0 ? arr.slice(0, maxCount) : arr);

  if (Array.isArray(slide?.metrics) && slide.metrics.length > 0) {
    return limitSlice(slide.metrics).map((m) => ({
      primaryStat: String(m.primaryStat || m.value || m.stat || ''),
      secondaryPercentage: String(m.secondaryPercentage || ''),
      label: String(m.label || ''),
      description: String(m.description || ''),
    }));
  }

  if (Array.isArray(slide?.chartData?.metrics) && slide.chartData.metrics.length > 0) {
    return limitSlice(slide.chartData.metrics).map((m) => ({
      primaryStat: String(m.primaryStat || m.value || m.stat || ''),
      secondaryPercentage: String(m.secondaryPercentage || ''),
      label: String(m.label || ''),
      description: String(m.description || ''),
    }));
  }

  const rawPoints =
    (Array.isArray(slide?.points) && slide.points.length > 0 && slide.points) ||
    (Array.isArray(slide?.cards) && slide.cards.length > 0 && slide.cards) ||
    [];

  if (rawPoints.length === 0) {
    return limitSlice([
      { primaryStat: '$5,000', secondaryPercentage: '+10%', label: 'Budget Adherence', description: 'On track with planned baseline' },
      { primaryStat: '10%', secondaryPercentage: '+2%', label: 'Efficiency Gain', description: 'Reduced cycle latency' },
      { primaryStat: '800', secondaryPercentage: '+18%', label: 'Volume Index', description: 'Measured delivery throughput' },
    ]);
  }

  return limitSlice(rawPoints).map((pt, idx) => {
    const text = typeof pt === 'string' ? pt.trim() : parseCardPoint(pt).title;
    const leading = text.match(
      /^\s*([+\-~≈]?\s*[$€£₹]?\s*\d+(?:[.,]\d+)?(?:\s?(?:%|×|x|X|K|M|B|ms|s|hrs?|days?|yrs?|\+))?)\s+(.+)$/
    );
    if (leading) {
      const rest = leading[2].trim();
      return {
        primaryStat: leading[1].trim(),
        secondaryPercentage: '',
        label: rest.charAt(0).toUpperCase() + rest.slice(1),
        description: '',
      };
    }
    const splitMatch = text.split(/\s*[:\-–]\s*/);
    if (splitMatch.length >= 2) {
      const firstHasNum = /\d/.test(splitMatch[0]);
      return {
        primaryStat: (firstHasNum ? splitMatch[0] : splitMatch[1]).trim(),
        secondaryPercentage: '',
        label: (firstHasNum ? splitMatch.slice(1).join(' - ') : splitMatch[0]).trim(),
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

export function truncateForSlide(text, maxLength = 100) {
  if (!text) return '';
  const trimmed = String(text).trim();
  if (trimmed.length <= maxLength) return trimmed;
  const cut = trimmed.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(' ');
  const cleanCut = lastSpace > maxLength * 0.45 ? cut.slice(0, lastSpace) : cut;
  return `${cleanCut}...`;
}

export function uint8ToBase64(uint8) {
  let binary = '';
  const len = uint8.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(uint8[i]);
  }
  return globalThis.btoa(binary);
}

const FIGMA_NON_VISUAL_LAYOUT_IDS = new Set([
  'cover-title',
  'cover',
  'closing-thanks',
  'table-of-contents',
  'agenda',
  'section-divider',
  'quote-highlight',
  'two-column-overview',
  'three-column-case-overview',
  'three-ideas-grid',
  'four-ideas-grid',
  'four-quadrant-discussion',
  'six-ideas-grid',
  'six-card-conclusion-grid',
  'swot-analysis',
  'expected-growth',
  'bar-chart-statistics',
  'investment-pie-chart',
  'traction-metrics',
  'kpi-metrics-highlight',
  'timing-roadmap',
  'milestones-timeline',
  'roadmap-infographic',
  'outcomes-recommendations-tree',
  'single-percentage-highlight',
  'big-number-highlight',
]);

export function shouldSlideUseCuratedVisual(slide) {
  if (!slide || slide.needsImage === false) return false;
  const lid = String(slide.layoutId || '').toLowerCase();
  const layout = String(slide.layout || '').toLowerCase();
  if (FIGMA_NON_VISUAL_LAYOUT_IDS.has(lid)) return false;
  if (['cover', 'closing', 'quote', 'title-only', 'two-column', 'three-column', 'comparison'].includes(layout)) {
    return false;
  }
  return (
    ['title-image', 'image-right', 'image-left', 'photo-showcase'].includes(layout) ||
    ['photo-showcase', 'problem-statement', 'solution-statement', 'abstract-summary-split', 'feature-image-statement'].includes(lid)
  );
}

/**
 * Ensures image bytes are encoded as Figma-compatible PNG, JPEG, or GIF (max 1440px, <= ~1.8MB).
 * Figma's figma.createImage() throws on WebP and SVG bytes.
 */
export async function ensureFigmaCompatibleImageBytes(rawBytes, maxDim = 1440) {
  if (!rawBytes || rawBytes.byteLength === 0) return null;
  const bytes = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
  const mime = detectImageMimeType(bytes);
  const figmaNative = mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/gif';

  if (figmaNative && bytes.byteLength <= 1800000) {
    return bytes;
  }

  if (typeof document === 'undefined' || typeof globalThis.Image === 'undefined') {
    return figmaNative ? bytes : null;
  }

  const decodeMime = mime === 'application/octet-stream' ? 'image/png' : mime;
  let objectUrl = '';
  try {
    const blob = new globalThis.Blob([bytes], { type: decodeMime });
    objectUrl = globalThis.URL.createObjectURL(blob);

    const img = await new Promise((resolve, reject) => {
      const el = new globalThis.Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = objectUrl;
    });

    const natW = img.naturalWidth || img.width || 1200;
    const natH = img.naturalHeight || img.height || 800;
    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const outW = Math.max(16, Math.round(natW * scale));
    const outH = Math.max(16, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return figmaNative ? bytes : null;

    ctx.drawImage(img, 0, 0, outW, outH);

    const canvasToBytes = (outMime, quality) =>
      new Promise((resolve) => {
        canvas.toBlob(
          (outBlob) => {
            if (!outBlob) {
              resolve(null);
              return;
            }
            outBlob
              .arrayBuffer()
              .then((ab) => resolve(new Uint8Array(ab)))
              .catch(() => resolve(null));
          },
          outMime,
          quality
        );
      });

    // Prefer crisp PNG; switch to high-quality JPEG if large photo
    let outBytes = await canvasToBytes('image/png', 1);
    if (!outBytes || outBytes.byteLength > 1500000) {
      const jpegBytes = await canvasToBytes('image/jpeg', 0.9);
      if (jpegBytes && jpegBytes.byteLength > 0) {
        outBytes = jpegBytes;
      }
    }
    return outBytes && outBytes.byteLength > 0 ? outBytes : figmaNative ? bytes : null;
  } catch (err) {
    console.warn('[FigmaExport] Image transcode failed:', err.message);
    return figmaNative ? bytes : null;
  } finally {
    if (objectUrl) {
      try {
        globalThis.URL.revokeObjectURL(objectUrl);
      } catch {
        // ignore cleanup error
      }
    }
  }
}
