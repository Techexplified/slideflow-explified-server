/**
 * llm.js
 *
 * Centralized Multi-Provider LLM abstraction for SlideFlow.
 * Provides a resilient multi-tier fallback architecture:
 *   Tier 1: OpenRouter (Primary & Free fallbacks)
 *   Tier 2: Groq (openai/gpt-oss-120B & fast open-weights)
 *   Tier 3: NVIDIA NIM (ChatNVIDIA: Llama-3.3, Nemotron)
 *   Tier 4: Google Gemini (ChatGoogleGenerativeAI: gemini-2.0-flash)
 *   Tier 5: Deterministic rule-based fallback
 */

import { ChatOpenAI } from "@langchain/openai";
import { ChatGroq } from "@langchain/groq";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

// ─────────────────────────────────────────────────────────────────
// ChatNVIDIA implementation (OpenAI-compatible NVIDIA NIM Catalog)
// ─────────────────────────────────────────────────────────────────

/**
 * ChatNVIDIA
 * Connects to NVIDIA NIM / API Catalog microservices via OpenAI-compatible API.
 */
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

// Re-export providers for direct access across the application
export { ChatOpenAI, ChatGroq, ChatGoogleGenerativeAI };

// ─────────────────────────────────────────────────────────────────
// Model Configurations & Fallback Tiers
// ─────────────────────────────────────────────────────────────────

export const LLM_CONFIG = {
  TIMEOUT_MS: parseInt(process.env.AI_TIMEOUT_MS || "4500", 10),
  MAX_TOKENS: 4000,
  TEMPERATURE: 0.2,

  OPENROUTER: {
    PRIMARY:
      process.env.OPENROUTER_MODEL?.trim() || "nvidia/nemotron-3.5-lightning:free",
    FALLBACKS: [
      "openrouter/free",
    ],
  },

  GROQ: {
    PRIMARY: process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-20b",
    FALLBACKS: [
      "openai/gpt-oss-20b",
      "llama-3.3-70b-versatile",
    ],
  },

  NVIDIA: {
    PRIMARY: process.env.NVIDIA_MODEL?.trim() || "nvidia/nemotron-3.5-lightning-30b-a3b",
    FALLBACKS: [
      "nvidia/nemotron-3.5-lightning-30b-a3b",
      "nvidia/nemotron-4-340b-instruct",
      "nvidia/nemotron-3.5-super-vl-120b-a12b",
      "meta/llama-3.1-70b-instruct",
    ],
  },

  GEMINI: {
    PRIMARY: process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash",
    FALLBACKS: ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-1.5-pro"],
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
    maxRetries: 0,
  });
}

// ─────────────────────────────────────────────────────────────────
// Output Normalizer & Parser
// ─────────────────────────────────────────────────────────────────

/**
 * Normalizes loose or alternate JSON keys returned by various LLM providers
 * into standard expected schema properties.
 */
function normalizeOutputData(parsed) {
  let data = { ...parsed };

  // Unpack nested results if wrapped in "result" or "data"
  if (data.result && typeof data.result === "object" && !Array.isArray(data.result)) {
    data = data.result;
  } else if (data.data && typeof data.data === "object" && !Array.isArray(data.data)) {
    data = data.data;
  }

  return data;
}

/**
 * Invokes an arbitrary LLM instance with structured output support,
 * falling back to raw JSON prompt parsing if tool-calling is unsupported.
 */
export async function invokeModelWithSchema(model, schema, messages) {
  // Strategy A: Native Structured Output
  try {
    if (typeof model.withStructuredOutput === "function") {
      const structuredModel = model.withStructuredOutput(schema);
      const res = await structuredModel.invoke(messages);
      if (res) return res;
    }
  } catch (_structuredErr) {
    // Proceed to raw JSON prompt fallback
  }

  // Strategy B: Raw JSON prompt with regex extraction & key normalization
  const jsonPrompt = [
    ...messages,
    {
      role: "user",
      content:
        "IMPORTANT: Respond ONLY with a valid JSON object matching the requested schema. Do NOT include markdown formatting or backticks, just the raw JSON object.",
    },
  ];

  const rawRes = await model.invoke(jsonPrompt);
  const textContent =
    typeof rawRes?.content === "string"
      ? rawRes.content
      : Array.isArray(rawRes?.content)
      ? rawRes.content
          .map((c) => (typeof c === "string" ? c : c?.text || JSON.stringify(c)))
          .join(" ")
      : JSON.stringify(rawRes?.content || "");

  const jsonMatch = textContent.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(`No JSON object found in response: ${textContent.slice(0, 150)}`);
  }

  const parsed = JSON.parse(jsonMatch[0]);
  const normalized = normalizeOutputData(parsed);
  return schema && typeof schema.parse === "function" ? schema.parse(normalized) : normalized;
}

// ─────────────────────────────────────────────────────────────────
// Multi-Tier AI Invocation Orchestrator
// ─────────────────────────────────────────────────────────────────

/**
 * invokeMultiProviderAi
 *
 * Sequentially executes:
 *   1. Tier 1: OpenRouter (Primary & free fallbacks)
 *   2. Tier 2: Groq (openai/gpt-oss-120B & fallbacks)
 *   3. Tier 3: NVIDIA NIM (ChatNVIDIA)
 *   4. Tier 4: Google Gemini (ChatGoogleGenerativeAI)
 *   5. Tier 5: Deterministic rule fallback (never breaks scanner)
 */
export async function invokeMultiProviderAi(
  schema,
  messages,
  checkLabel,
  fallbackValue
) {
  // ─── TIER 1: OpenRouter ───
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openRouterKey) {
    const primary = LLM_CONFIG.OPENROUTER.PRIMARY;
    const candidates = [
      primary,
      ...LLM_CONFIG.OPENROUTER.FALLBACKS.filter((m) => m !== primary),
    ];

    for (const modelName of candidates) {
      try {
        console.log(`[${checkLabel}] [Tier 1: OpenRouter] Querying model: ${modelName}`);
        const model = createOpenRouterModel(modelName);
        const result = await invokeModelWithSchema(model, schema, messages);
        console.log(`[${checkLabel}] [Tier 1: OpenRouter] Succeeded with model: ${modelName}`);
        return result;
      } catch (err) {
        console.warn(
          `[${checkLabel}] [Tier 1: OpenRouter] Model ${modelName} failed (${err?.message || err}). Trying next...`
        );
      }
    }
    console.warn(`[${checkLabel}] Tier 1 (OpenRouter) exhausted. Escalating to Tier 2 (Groq)...`);
  } else {
    console.log(`[${checkLabel}] No OPENROUTER_API_KEY found. Checking Tier 2 (Groq)...`);
  }

  // ─── TIER 2: Groq ───
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    const primary = LLM_CONFIG.GROQ.PRIMARY;
    const candidates = [
      primary,
      ...LLM_CONFIG.GROQ.FALLBACKS.filter((m) => m !== primary),
    ];

    for (const modelName of candidates) {
      try {
        console.log(`[${checkLabel}] [Tier 2: Groq] Querying model: ${modelName}`);
        const model = createGroqModel(modelName);
        const result = await invokeModelWithSchema(model, schema, messages);
        console.log(`[${checkLabel}] [Tier 2: Groq] Succeeded with model: ${modelName}`);
        return result;
      } catch (err) {
        console.warn(
          `[${checkLabel}] [Tier 2: Groq] Model ${modelName} failed (${err?.message || err}). Trying next...`
        );
      }
    }
    console.warn(`[${checkLabel}] Tier 2 (Groq) exhausted. Escalating to Tier 3 (NVIDIA)...`);
  } else {
    console.log(`[${checkLabel}] No GROQ_API_KEY found. Checking Tier 3 (NVIDIA)...`);
  }

  // ─── TIER 3: NVIDIA (ChatNVIDIA) ───
  const nvidiaKey =
    process.env.NVIDIA_API_KEY?.trim() ||
    process.env.NVIDIA_NIM_API_KEY?.trim();
  if (nvidiaKey) {
    const primary = LLM_CONFIG.NVIDIA.PRIMARY;
    const candidates = [
      primary,
      ...LLM_CONFIG.NVIDIA.FALLBACKS.filter((m) => m !== primary),
    ];

    for (const modelName of candidates) {
      try {
        console.log(`[${checkLabel}] [Tier 3: NVIDIA] Querying model: ${modelName}`);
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
  } else {
    console.log(`[${checkLabel}] No NVIDIA_API_KEY found. Checking Tier 4 (Gemini)...`);
  }

  // ─── TIER 4: Gemini (ChatGoogleGenerativeAI) ───
  const geminiKey =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim();
  if (geminiKey) {
    const primary = LLM_CONFIG.GEMINI.PRIMARY;
    const candidates = [
      primary,
      ...LLM_CONFIG.GEMINI.FALLBACKS.filter((m) => m !== primary),
    ];

    for (const modelName of candidates) {
      try {
        console.log(`[${checkLabel}] [Tier 4: Gemini] Querying model: ${modelName}`);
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
  } else {
    console.log(`[${checkLabel}] No GEMINI_API_KEY / GOOGLE_API_KEY found.`);
  }

  // ─── TIER 5: Deterministic Rule Fallback ───
  console.warn(
    `[${checkLabel}] All AI tiers exhausted or failed. Using deterministic rule fallback.`
  );
  return fallbackValue;
}

// Backwards-compatible alias for existing callers
export const invokeAiWithFallback = invokeMultiProviderAi;

// Utility timeout wrapper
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

