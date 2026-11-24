/**
 * templateResolver.js
 *
 * Reads, caches, and indexes presentation template definitions from the template/ folder:
 *   1. Pitch Deck: template/pitch-deck.json (freesia-pitch-deck)
 *   2. Case Study: template/case-study.json (clinical-case-study)
 *   3. Client Review: template/client-review.json (client-review)
 *
 * Provides layout definitions, content constraints, and validation rules to downstream engines.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Template file resolution map
const TEMPLATE_FILE_MAP = {
  'pitch': 'pitch-deck.json',
  'freesia-pitch-deck': 'pitch-deck.json',
  'case': 'case-study.json',
  'clinical-case-study': 'case-study.json',
  'case-study': 'case-study.json',
  'client': 'client-review.json',
  'client-review': 'client-review.json',
};

const BASE_DIRS = [
  path.resolve(__dirname, '../../../template'),
  path.resolve(__dirname, '../../template'),
  path.resolve(process.cwd(), 'template'),
  path.resolve(process.cwd(), '../template'),
];

const templateCache = new Map();
const layoutIndexMap = new Map();

function resolveTemplateFile(templateId = 'pitch') {
  const normId = (templateId || 'pitch').toLowerCase().trim();
  const targetFilename = TEMPLATE_FILE_MAP[normId] || 'pitch-deck.json';

  for (const baseDir of BASE_DIRS) {
    const candidate = path.join(baseDir, targetFilename);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  // Fallback to ppt.json if specific file is not found
  for (const baseDir of BASE_DIRS) {
    const fallback = path.join(baseDir, 'ppt.json');
    if (fs.existsSync(fallback)) {
      return fallback;
    }
  }

  throw new Error(`Template file "${targetFilename}" not found in template directories.`);
}

export function loadTemplate(templateId = 'pitch') {
  const normId = (templateId || 'pitch').toLowerCase().trim();
  if (templateCache.has(normId)) {
    return templateCache.get(normId);
  }

  const templatePath = resolveTemplateFile(normId);

  try {
    const rawData = fs.readFileSync(templatePath, 'utf8');
    const parsed = JSON.parse(rawData);

    // Normalize canonical ID
    parsed.canonicalTemplateId =
      normId === 'case' || normId === 'clinical-case-study' || normId === 'case-study'
        ? 'clinical-case-study'
        : normId === 'client' || normId === 'client-review'
        ? 'client-review'
        : 'freesia-pitch-deck';

    // Index layouts for fast lookup
    const layoutMap = new Map();
    if (Array.isArray(parsed.layouts)) {
      for (const layout of parsed.layouts) {
        layoutMap.set(layout.layoutId, layout);
      }
    }

    templateCache.set(normId, parsed);
    templateCache.set(parsed.templateId, parsed);
    templateCache.set(parsed.canonicalTemplateId, parsed);
    layoutIndexMap.set(parsed.canonicalTemplateId, layoutMap);

    console.log(
      `[TemplateResolver] Loaded template "${parsed.templateName || parsed.templateId}" (${layoutMap.size} layouts) from ${templatePath}`
    );
    return parsed;
  } catch (err) {
    console.error(`[TemplateResolver] Failed to load template for "${templateId}":`, err.message);
    throw err;
  }
}

export function getTemplate(templateId = 'pitch') {
  const normId = (templateId || 'pitch').toLowerCase().trim();
  if (!templateCache.has(normId)) {
    return loadTemplate(normId);
  }
  return templateCache.get(normId);
}

export function getAllLayouts(templateId = 'pitch') {
  const tpl = getTemplate(templateId);
  const layoutMap = layoutIndexMap.get(tpl.canonicalTemplateId || tpl.templateId);
  if (layoutMap) {
    return Array.from(layoutMap.values());
  }
  return tpl.layouts || [];
}

export function getLayout(layoutId, templateId = 'pitch') {
  const tpl = getTemplate(templateId);
  const layoutMap = layoutIndexMap.get(tpl.canonicalTemplateId || tpl.templateId);
  if (layoutMap && layoutMap.has(layoutId)) {
    return layoutMap.get(layoutId);
  }
  // Cross-template fallback
  for (const map of layoutIndexMap.values()) {
    if (map.has(layoutId)) {
      return map.get(layoutId);
    }
  }
  return null;
}

export function getAllLayoutIds(templateId = 'pitch') {
  const layouts = getAllLayouts(templateId);
  return layouts.map((l) => l.layoutId);
}

export function getLayoutSummariesForPlanner(templateId = 'pitch') {
  const layouts = getAllLayouts(templateId);
  return layouts.map((l) => ({
    layoutId: l.layoutId,
    name: l.layoutName,
    purpose: l.purpose,
    supportedVisualTypes: l.supportedVisualTypes || ['none'],
  }));
}

export function formatLayoutMenuForPrompt(templateId = 'pitch') {
  const summaries = getLayoutSummariesForPlanner(templateId);
  return summaries
    .map(
      (s) =>
        `- "${s.layoutId}": ${s.purpose} (Visual types: [${s.supportedVisualTypes.join(', ')}])`
    )
    .join('\n');
}

export function validateSlideAgainstLayout(slide, layoutId, templateId = 'pitch') {
  const layout = getLayout(layoutId, templateId);
  const errors = [];

  if (!layout) {
    errors.push(`Unknown layoutId: "${layoutId}"`);
    return { valid: false, errors };
  }

  const required = layout.requiredFields || [];
  for (const field of required) {
    let val = slide[field];
    if (field === 'image') {
      val = slide.image || slide.imageUrl || slide.customImageUrl || slide.imagePrompt || (slide.visualType === 'image');
    } else if (field === 'sections') {
      val = slide.sections || slide.points || slide.pillars || slide.cards;
    } else if (field === 'columns') {
      val = slide.columns || slide.points || slide.cards;
    } else if (field === 'items') {
      val = slide.items || slide.quadrants || slide.points || slide.cards;
    } else if (field === 'cards') {
      val = slide.cards || slide.points || slide.components || slide.columns;
    } else if (field === 'points') {
      val = slide.points || slide.cards || slide.columns || slide.items || slide.sections;
    } else if (field === 'metrics') {
      val = slide.metrics || slide.stats || slide.cards || slide.kpis;
    } else if (field === 'body') {
      val = slide.body || slide.description;
    }

    if (val === undefined || val === null || val === '') {
      errors.push(`Layout "${layoutId}" missing required field: "${field}"`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
