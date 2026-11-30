/**
 * Document Service: Extracts, chunks, and summarizes DOCX, PDF, and TXT files.
 * Prevents token overflow by automatically compressing large documents.
 */

import mammoth from 'mammoth';
import { invokeMultiProviderAi } from './llm.js';
import { z } from 'zod';

const TOKEN_WORD_THRESHOLD = 8000; // Documents up to 8,000 words stay verbatim

let cachedPdfModule = null;

function ensurePdfDomGlobals() {
  if (typeof globalThis.DOMMatrix === 'undefined') {
    globalThis.DOMMatrix = class DOMMatrix {
      constructor(init) {
        const vals = Array.isArray(init) && init.length >= 6 ? init : [1, 0, 0, 1, 0, 0];
        [this.a, this.b, this.c, this.d, this.e, this.f] = vals;
      }
    };
  }
  if (typeof globalThis.ImageData === 'undefined') {
    globalThis.ImageData = class ImageData {};
  }
  if (typeof globalThis.Path2D === 'undefined') {
    globalThis.Path2D = class Path2D {};
  }
}

async function loadPdfModule() {
  if (cachedPdfModule) return cachedPdfModule;
  ensurePdfDomGlobals();
  cachedPdfModule = await import('pdf-parse');
  return cachedPdfModule;
}

export async function extractTextFromDocx(buffer) {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return result.value || '';
  } catch (err) {
    console.error('[DocumentService] Failed to parse DOCX:', err.message);
    throw new Error(`Failed to parse DOCX document: ${err.message}`);
  }
}

export async function extractTextFromPdf(buffer) {
  try {
    const pdfModule = await loadPdfModule();
    const fn = typeof pdfModule === 'function' ? pdfModule : pdfModule?.default;
    if (typeof fn === 'function') {
      const data = await fn(buffer);
      return data?.text || '';
    }
    const PDFParseClass = pdfModule?.PDFParse || pdfModule?.default?.PDFParse;
    if (PDFParseClass) {
      const parser = new PDFParseClass({ data: buffer });
      try {
        const result = await parser.getText();
        return typeof result === 'string' ? result : result?.text || '';
      } finally {
        await parser.destroy?.();
      }
    }
    throw new Error('Unsupported PDF parse engine format');
  } catch (err) {
    console.error('[DocumentService] Failed to parse PDF:', err.message);
    throw new Error(`Failed to parse PDF document: ${err.message}`);
  }
}

/**
 * Splits large text into overlapping chunks
 */
export function chunkText(text, maxWords = 1000, overlap = 100) {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return [text];

  const chunks = [];
  let start = 0;
  while (start < words.length) {
    const end = Math.min(start + maxWords, words.length);
    chunks.push(words.slice(start, end).join(' '));
    if (end === words.length) break;
    start += maxWords - overlap;
  }
  return chunks;
}

/**
 * Fast Extractive Fallback if AI summarizer fails or is offline
 */
function extractiveSummary(text, maxWords = 800) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const prioritized = [];

  for (const line of lines) {
    // Keep headings, bullets, numbers, and key statements
    if (
      line.startsWith('#') ||
      line.startsWith('•') ||
      line.startsWith('-') ||
      /^\d+[.)]/.test(line) ||
      line.toLowerCase().includes('problem') ||
      line.toLowerCase().includes('solution') ||
      line.toLowerCase().includes('metric') ||
      line.toLowerCase().includes('roadmap') ||
      line.toLowerCase().includes('feature')
    ) {
      prioritized.push(line);
    }
  }

  const combined = prioritized.length > 0 ? prioritized.join('\n') : text;
  const words = combined.split(/\s+/).filter(Boolean);
  return words.slice(0, maxWords).join(' ');
}

const SummarySchema = z.object({
  summary: z.string(),
  keyTakeaways: z.array(z.string()).default([]),
  metrics: z.array(z.string()).default([]),
});

/**
 * Semantic Summarizer for large documents (> 1200 words)
 */
export async function summarizeDocumentIfLarge(rawText, filename = '') {
  const words = rawText.split(/\s+/).filter(Boolean);
  if (words.length <= TOKEN_WORD_THRESHOLD) {
    return {
      text: rawText,
      wasSummarized: false,
      originalWordCount: words.length,
      compressedWordCount: words.length,
    };
  }

  console.log(`[DocumentService] Document "${filename}" has ${words.length} words. Triggering fast semantic compression...`);

  // Sample representative chunks across beginning, middle, and end
  const sample =
    words.length > 8000
      ? [
          ...words.slice(0, 3000),
          '\n\n[... Core Sections ...]\n\n',
          ...words.slice(Math.floor(words.length / 2) - 1500, Math.floor(words.length / 2) + 1500),
          '\n\n[... Results, Metrics & Conclusions ...]\n\n',
          ...words.slice(words.length - 2500),
        ].join(' ')
      : words.join(' ');

  try {
    const messages = [
      {
        role: 'system',
        content: `You are an expert executive presentation consultant. 
Extract the most critical strategic pillars, problem statements, solutions, metrics, and roadmap milestones from this document so it can be transformed into a slide deck.
Format your output as a comprehensive summary with structured bullet points and metrics.`,
      },
      {
        role: 'user',
        content: `Document Content:\n\n${sample}`,
      },
    ];

    const fallback = {
      summary: extractiveSummary(rawText, 800),
      keyTakeaways: [],
      metrics: [],
    };

    const res = await invokeMultiProviderAi(
      SummarySchema,
      messages,
      'DocSummarizer',
      fallback
    );

    const compressedText = `
### Executive Summary
${res.summary || ''}

### Key Takeaways
${(res.keyTakeaways || []).map((t) => `• ${t}`).join('\n')}

### Metrics & Data Points
${(res.metrics || []).map((m) => `• ${m}`).join('\n')}
    `.trim();

    const compressedWords = compressedText.split(/\s+/).filter(Boolean).length;
    console.log(`[DocumentService] Compressed ${words.length} words -> ${compressedWords} words.`);

    return {
      text: compressedText,
      wasSummarized: true,
      originalWordCount: words.length,
      compressedWordCount: compressedWords,
    };
  } catch (err) {
    console.warn('[DocumentService] AI Summarization failed, using extractive fallback:', err.message);
    const fallbackText = extractiveSummary(rawText, 800);
    return {
      text: fallbackText,
      wasSummarized: true,
      originalWordCount: words.length,
      compressedWordCount: fallbackText.split(/\s+/).filter(Boolean).length,
    };
  }
}

export async function parseDocumentPayload({ base64, mimeType = '', filename = '' }) {
  if (!base64) {
    throw new Error('Missing document base64 data');
  }

  const cleanBase64 = base64.replace(/^data:[^;]+;base64,/, '');
  const buffer = Buffer.from(cleanBase64, 'base64');

  const ext = (filename.split('.').pop() || '').toLowerCase();
  let extractedText = '';

  if (ext === 'docx' || mimeType.includes('wordprocessingml') || mimeType.includes('docx')) {
    extractedText = await extractTextFromDocx(buffer);
  } else if (ext === 'pdf' || mimeType.includes('pdf')) {
    extractedText = await extractTextFromPdf(buffer);
  } else {
    extractedText = buffer.toString('utf-8');
  }

  const cleanedText = extractedText
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Compress if larger than threshold
  const summaryResult = await summarizeDocumentIfLarge(cleanedText, filename);

  return {
    filename,
    characterCount: summaryResult.text.length,
    wordCount: summaryResult.compressedWordCount,
    originalWordCount: summaryResult.originalWordCount,
    wasSummarized: summaryResult.wasSummarized,
    text: summaryResult.text,
  };
}
