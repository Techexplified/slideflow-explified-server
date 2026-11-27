/**
 * llm.js
 *
 * Centralized Multi-Provider LLM abstraction for SlideFlow.
 * Resilient multi-tier fallback architecture:
 *   Tier 1: OpenRouter (Active free/low-cost open-weights)
 *   Tier 2: Groq (Ultra-fast Llama-3.3 & DeepSeek distillations)
 *   Tier 3: NVIDIA NIM (Active catalog: Llama-3.3-70b, Nemotron-70b)
 *   Tier 4: Google Gemini (gemini-3.8-flash)
 *   Tier 5: Deterministic rule-based fallback
 */

import { ChatOpenAI } from "@langchain/openai";
import { ChatGroq } from "@langchain/groq";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

// ─────────────────────────────────────────────────────────────────
// ChatNVIDIA implementation (OpenAI-compatible NVIDIA NIM Catalog)
// ─────────────────────────────────────────────────────────────────

export class ChatNVIDIA extends ChatOpenAI {
  constructor(fields = {}) {
    const apiKey =
      fields.apiKey ||
      process.env.NVIDIA_API_KEY?.trim() ||
      process.env.NVIDIA_NIM_API_KEY?.trim() ||
      "";

    const { apiKey: _key, configuration, ...rest } = fields;

    super({
      model: fields.model || "meta/llama-3.3-70b-instruct",
      temperature: fields.temperature ?? 0.2,
      apiKey: apiKey,
      configuration: {
        baseURL: "https://integrate.api.nvidia.com/v1",
        ...(configuration || {}),
      },
      ...rest,
    });
  }
}

export { ChatOpenAI, ChatGroq, ChatGoogleGenerativeAI };

// ─────────────────────────────────────────────────────────────────
// Model Configurations & Fallback Tiers
// ─────────────────────────────────────────────────────────────────

export const LLM_CONFIG = {
  // Configured to 60 seconds (60,000 ms) to support multi-slide deck generations
  TIMEOUT_MS: parseInt(process.env.AI_TIMEOUT_MS || "60000", 10),
  MAX_TOKENS: 4000,
  TEMPERATURE: 0.2,

  OPENROUTER: {
    PRIMARY:
      process.env.OPENROUTER_MODEL?.trim() || "nvidia/nemotron-3.5-super-vl:free",
    FALLBACKS: [
    "nvidia/nemotron-3.5-super-vl:free",
    "nvidia/nemotron-3.5-lightning:free",
    "nvidia/nemotron-3-ultra-550b-a55b:free",
    "nvidia/nemotron-3-nano-omni:free",

    // Google LLMs
    "google/gemma-4-26b-a4b-it:free",
    "google/gemma-4-31b-it:free",
    ],
  },

  GROQ: {
    PRIMARY: process.env.GROQ_MODEL?.trim() || "qwen/qwen3.8-27b",
    FALLBACKS: [
      "openai/gpt-oss-20b",
      "qwen/qwen3.8-27b",
      "openai/gpt-oss-120b",
    ],
  },

  NVIDIA: {
    PRIMARY: process.env.NVIDIA_MODEL?.trim() || "meta/llama-3.3-70b-instruct",
    FALLBACKS: [
      "nvidia/nemotron-3.5-bolt-e4b",
      "nvidia/nemotron-3.5-lightning-30b-a3b",
      "nvidia/nemotron-3-ultra-550b-a55b",
      "mistralai/mistral-large-4",
      "minimaxai/minimax-m3.1-flash",
      "z-ai/glm-5-3-flash"
    ],
  },

  GEMINI: {
    PRIMARY: process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash",
    FALLBACKS: ["gemini-3.8-flash"],
  },
};

// ─────────────────────────────────────────────────────────────────
// Factory Helpers
// ─────────────────────────────────────────────────────────────────

export function createOpenRouterModel(modelName) {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim() || "";
  return new ChatOpenAI({
    model: modelName,
    temperature: LLM_CONFIG.TEMPERATURE,
    apiKey,
    maxTokens: LLM_CONFIG.MAX_TOKENS,
    timeout: LLM_CONFIG.TIMEOUT_MS,
    maxRetries: 0,
    configuration: {
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": "https://slideflow.app",
        "X-Title": "SlideFlow",
      },
    },
  });
}

export function createGroqModel(modelName) {
  const apiKey = process.env.GROQ_API_KEY?.trim() || "";
  return new ChatGroq({
    apiKey,
    model: modelName,
    temperature: LLM_CONFIG.TEMPERATURE,
    maxTokens: LLM_CONFIG.MAX_TOKENS,
    timeout: LLM_CONFIG.TIMEOUT_MS,
    maxRetries: 0,
  });
}

export function createNvidiaModel(modelName) {
  const apiKey =
    process.env.NVIDIA_API_KEY?.trim() ||
    process.env.NVIDIA_NIM_API_KEY?.trim() ||
    "";
  return new ChatNVIDIA({
    apiKey,
    model: modelName,
    temperature: LLM_CONFIG.TEMPERATURE,
    maxTokens: LLM_CONFIG.MAX_TOKENS,
    timeout: LLM_CONFIG.TIMEOUT_MS,
    maxRetries: 0,
  });
}

export function createGeminiModel(modelName) {
  const apiKey =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    "";
  return new ChatGoogleGenerativeAI({
    apiKey,
    model: modelName,
    temperature: LLM_CONFIG.TEMPERATURE,
    maxOutputTokens: LLM_CONFIG.MAX_TOKENS,
    timeout: LLM_CONFIG.TIMEOUT_MS,
    maxRetries: 0,
  });
}

// ─────────────────────────────────────────────────────────────────
// Output Normalizer & Parser
// ─────────────────────────────────────────────────────────────────

function normalizeOutputData(parsed) {
  let data = { ...parsed };

  // Unwrap outer wrappers if present
  if (data.result && typeof data.result === "object" && !Array.isArray(data.result)) {
    data = data.result;
  } else if (data.data && typeof data.data === "object" && !Array.isArray(data.data)) {
    data = data.data;
  } else if (data.presentationPlan && typeof data.presentationPlan === "object" && !Array.isArray(data.presentationPlan)) {
    data = data.presentationPlan;
  } else if (data.presentation && typeof data.presentation === "object" && !Array.isArray(data.presentation)) {
    data = data.presentation;
  } else if (data.response && typeof data.response === "object" && !Array.isArray(data.response)) {
    data = data.response;
  }

  // Plan / slides list normalization
  if (!Array.isArray(data.plan) && Array.isArray(data.slides)) {
    data.plan = data.slides;
  } else if (!Array.isArray(data.slides) && Array.isArray(data.plan)) {
    data.slides = data.plan;
  }

  // Title normalization
  if (!data.deckTitle && (data.title || data.presentationTitle || data.deck_title || data.name)) {
    data.deckTitle = data.title || data.presentationTitle || data.deck_title || data.name;
  }

  // Slide count normalization
  if (data.slideCount === undefined || data.slideCount === null) {
    if (data.totalSlides !== undefined) data.slideCount = data.totalSlides;
    else if (data.total_slides !== undefined) data.slideCount = data.total_slides;
    else if (Array.isArray(data.plan)) data.slideCount = data.plan.length;
    else if (Array.isArray(data.slides)) data.slideCount = data.slides.length;
  }

  // Plan items normalization (purpose, visualType, layoutId)
  if (Array.isArray(data.plan)) {
    data.plan = data.plan.map((item, idx) => {
      if (!item || typeof item !== "object") return item;
      const purpose =
        item.purpose ||
        item.description ||
        item.objective ||
        item.goal ||
        item.summary ||
        item.guidance ||
        `Slide ${idx + 1} overview`;

      let visualType = (item.visualType || item.visual_type || item.visual || "none").toString().toLowerCase().trim();
      if (visualType.includes("img") || visualType.includes("photo") || visualType.includes("pic")) {
        visualType = "image";
      } else if (visualType.includes("chart") || visualType.includes("graph") || visualType.includes("bar") || visualType.includes("pie") || visualType.includes("metric")) {
        visualType = "chart";
      } else if (visualType.includes("diag") || visualType.includes("map") || visualType.includes("flow") || visualType.includes("tree") || visualType.includes("timeline")) {
        visualType = "diagram";
      } else if (!["none", "image", "chart", "diagram"].includes(visualType)) {
        visualType = "none";
      }

      return {
        ...item,
        slideIndex: item.slideIndex || item.slide_index || idx + 1,
        layoutId: item.layoutId || item.layout_id || item.layout || (idx === 0 ? "cover-title" : "title-image"),
        title: item.title || `Slide ${idx + 1}`,
        purpose,
        visualType,
        guidance: item.guidance || purpose,
      };
    });
  }

  return data;
}

export async function invokeModelWithSchema(model, schema, messages) {
  // Strategy A: Native Structured Output
  try {
    if (typeof model.withStructuredOutput === "function") {
      const structuredModel = model.withStructuredOutput(schema);
      const res = await structuredModel.invoke(messages);
      if (res) {
        console.log(`[LLM: ${model?.model || 'model'}] Native structured response received successfully.`);
        return res;
      }
    }
  } catch (_structuredErr) {
    // Proceed to raw JSON prompt fallback
  }

  // Strategy B: Raw JSON prompt with regex extraction & markdown sanitization
  const jsonPrompt = [
    ...messages,
    {
      role: "user",
      content:
        "IMPORTANT: Respond ONLY with a valid JSON object matching the requested schema. Do NOT include markdown code blocks, backticks, or preamble.",
    },
  ];

  const rawRes = await model.invoke(jsonPrompt);
  let textContent =
    typeof rawRes?.content === "string"
      ? rawRes.content
      : Array.isArray(rawRes?.content)
      ? rawRes.content
          .map((c) => (typeof c === "string" ? c : c?.text || JSON.stringify(c)))
          .join(" ")
      : JSON.stringify(rawRes?.content || "");

  // Strip markdown code fences (```json ... ```)
  textContent = textContent.replace(/```(?:json)?/gi, "").replace(/```/g, "").trim();

  console.log(`[LLM: ${model?.model || 'model'}] Raw JSON text response received (${textContent.length} chars).`);

  const jsonMatch = textContent.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(`No JSON object found in response: ${textContent.slice(0, 150)}`);
  }

  const parsed = JSON.parse(jsonMatch[0]);
  const normalized = normalizeOutputData(parsed);

  return schema && typeof schema.parse === "function"
    ? schema.parse(normalized)
    : normalized;
}

// ─────────────────────────────────────────────────────────────────
// Multi-Tier AI Invocation Orchestrator
// ─────────────────────────────────────────────────────────────────

export async function invokeMultiProviderAi(
  schema,
  messages,
  checkLabel,
  fallbackValue
) {
  const startTime = Date.now();
  const MAX_GLOBAL_BUDGET_MS = 120000; // 2-minute total ceiling before fallback

  const hasRemainingBudget = () => Date.now() - startTime < MAX_GLOBAL_BUDGET_MS;

  // ─── TIER 1: Groq (Ultra-fast, 1.2s responses) ───
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey && hasRemainingBudget()) {
    const candidates = [
      LLM_CONFIG.GROQ.PRIMARY,
      ...LLM_CONFIG.GROQ.FALLBACKS.filter((m) => m !== LLM_CONFIG.GROQ.PRIMARY),
    ];

    for (const modelName of candidates) {
      if (!hasRemainingBudget()) break;
      try {
        console.log(`[${checkLabel}] [Tier 1: Groq] Querying model: ${modelName} (60s limit)...`);
        const model = createGroqModel(modelName);
        const result = await invokeModelWithSchema(model, schema, messages);
        console.log(`[${checkLabel}] [Tier 1: Groq] Succeeded with model: ${modelName}`);
        return result;
      } catch (err) {
        console.warn(
          `[${checkLabel}] [Tier 1: Groq] Model ${modelName} failed (${err?.message || err}). Trying next...`
        );
      }
    }
    console.warn(`[${checkLabel}] Tier 1 (Groq) exhausted. Escalating to Tier 2 (OpenRouter)...`);
  } else if (!groqKey) {
    console.log(`[${checkLabel}] No GROQ_API_KEY found. Checking Tier 2 (OpenRouter)...`);
  }

  // ─── TIER 2: OpenRouter ───
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openRouterKey && hasRemainingBudget()) {
    const candidates = [
      LLM_CONFIG.OPENROUTER.PRIMARY,
      ...LLM_CONFIG.OPENROUTER.FALLBACKS.filter((m) => m !== LLM_CONFIG.OPENROUTER.PRIMARY),
    ];

    for (const modelName of candidates) {
      if (!hasRemainingBudget()) break;
      try {
        console.log(`[${checkLabel}] [Tier 2: OpenRouter] Querying model: ${modelName} (60s limit)...`);
        const model = createOpenRouterModel(modelName);
        const result = await invokeModelWithSchema(model, schema, messages);
        console.log(`[${checkLabel}] [Tier 2: OpenRouter] Succeeded with model: ${modelName}`);
        return result;
      } catch (err) {
        console.warn(
          `[${checkLabel}] [Tier 2: OpenRouter] Model ${modelName} failed (${err?.message || err}). Trying next...`
        );
      }
    }
    console.warn(`[${checkLabel}] Tier 2 (OpenRouter) exhausted. Escalating to Tier 3 (NVIDIA)...`);
  } else if (!openRouterKey) {
    console.log(`[${checkLabel}] No OPENROUTER_API_KEY found. Checking Tier 3 (NVIDIA)...`);
  }

  // ─── TIER 3: NVIDIA (ChatNVIDIA) ───
  const nvidiaKey =
    process.env.NVIDIA_API_KEY?.trim() ||
    process.env.NVIDIA_NIM_API_KEY?.trim();
  if (nvidiaKey && hasRemainingBudget()) {
    const candidates = [
      LLM_CONFIG.NVIDIA.PRIMARY,
      ...LLM_CONFIG.NVIDIA.FALLBACKS.filter((m) => m !== LLM_CONFIG.NVIDIA.PRIMARY),
    ];

    for (const modelName of candidates) {
      if (!hasRemainingBudget()) break;
      try {
        console.log(`[${checkLabel}] [Tier 3: NVIDIA] Querying model: ${modelName} (60s limit)...`);
        const model = createNvidiaModel(modelName);
        const result = await invokeModelWithSchema(model, schema, messages);
        console.log(`[${checkLabel}] [Tier 3: NVIDIA] Succeeded with model: ${modelName}`);
        return result;
      } catch (err) {
        console.warn(
          `[${checkLabel}] [Tier 3: NVIDIA] Model ${modelName} failed (${err?.message || err}). Trying next...`
        );
      }
    }
    console.warn(`[${checkLabel}] Tier 3 (NVIDIA) exhausted. Escalating to Tier 4 (Gemini)...`);
  } else if (!nvidiaKey) {
    console.log(`[${checkLabel}] No NVIDIA_API_KEY found. Checking Tier 4 (Gemini)...`);
  }

  // ─── TIER 4: Gemini (ChatGoogleGenerativeAI) ───
  const geminiKey =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim();
  if (geminiKey && hasRemainingBudget()) {
    const candidates = [
      LLM_CONFIG.GEMINI.PRIMARY,
      ...LLM_CONFIG.GEMINI.FALLBACKS.filter((m) => m !== LLM_CONFIG.GEMINI.PRIMARY),
    ];

    for (const modelName of candidates) {
      if (!hasRemainingBudget()) break;
      try {
        console.log(`[${checkLabel}] [Tier 4: Gemini] Querying model: ${modelName} (60s limit)...`);
        const model = createGeminiModel(modelName);
        const result = await invokeModelWithSchema(model, schema, messages);
        console.log(`[${checkLabel}] [Tier 4: Gemini] Succeeded with model: ${modelName}`);
        return result;
      } catch (err) {
        console.warn(
          `[${checkLabel}] [Tier 4: Gemini] Model ${modelName} failed (${err?.message || err}). Trying next...`
        );
      }
    }
    console.warn(`[${checkLabel}] Tier 4 (Gemini) exhausted.`);
  } else if (!geminiKey) {
    console.log(`[${checkLabel}] No GEMINI_API_KEY / GOOGLE_API_KEY found.`);
  }

  // ─── TIER 5: Deterministic Rule Fallback ───
  console.warn(
    `[${checkLabel}] All AI tiers exhausted, failed, or budget exceeded. Using deterministic rule fallback.`
  );
  return fallbackValue;
}

export const invokeAiWithFallback = invokeMultiProviderAi;

export function withTimeout(promise, ms, fallback) {
  let timer;
  const timeoutPromise = new Promise((resolve) => {
    timer = setTimeout(() => {
      console.warn(
        `[AI-Timeout] Operation timed out after ${ms / 1000}s, using rule fallback.`
      );
      resolve(fallback);
    }, ms);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
}