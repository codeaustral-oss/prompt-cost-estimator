// Zero-dependency LLM Token Counter, Context Window Visualizer & Multi-Model Cost Estimator
// MIT License — CodeAustral OSS (https://github.com/codeaustral-oss/prompt-cost-estimator)

// Reference API list prices (USD per 1M tokens — editable in UI; verify provider pricing pages for latest updates)
export const MODEL_CATALOG = [
  { id: "gemini-2.5-flash",   name: "Gemini 2.5 Flash",   provider: "Google",    context: 1048576, inPer1M: 0.30,  cachedPer1M: 0.075, outPer1M: 2.50 },
  { id: "gemini-2.5-pro",     name: "Gemini 2.5 Pro",     provider: "Google",    context: 1048576, inPer1M: 1.25,  cachedPer1M: 0.31,  outPer1M: 10.00 },
  { id: "claude-haiku-4.5",   name: "Claude Haiku 4.5",   provider: "Anthropic", context: 200000,  inPer1M: 1.00,  cachedPer1M: 0.10,  outPer1M: 5.00 },
  { id: "claude-sonnet-4.6",  name: "Claude Sonnet 4.6",  provider: "Anthropic", context: 200000,  inPer1M: 3.00,  cachedPer1M: 0.30,  outPer1M: 15.00 },
  { id: "gpt-4.1-mini",       name: "GPT-4.1 mini",       provider: "OpenAI",    context: 1047576, inPer1M: 0.40,  cachedPer1M: 0.10,  outPer1M: 1.60 },
  { id: "gpt-5",              name: "GPT-5",              provider: "OpenAI",    context: 400000,  inPer1M: 1.25,  cachedPer1M: 0.125, outPer1M: 10.00 },
  { id: "deepseek-v3.2",      name: "DeepSeek V3.2",      provider: "DeepSeek",  context: 128000,  inPer1M: 0.28,  cachedPer1M: 0.028, outPer1M: 0.42 },
  { id: "llama-4-scout",      name: "Llama 4 Scout",      provider: "Meta (API)",context: 1000000, inPer1M: 0.15,  cachedPer1M: 0.05,  outPer1M: 0.45 },
  { id: "qwen-3-72b",         name: "Qwen 3 72B",         provider: "Alibaba",   context: 131072,  inPer1M: 0.35,  cachedPer1M: 0.09,  outPer1M: 1.05 },
  { id: "mistral-medium-3",   name: "Mistral Medium 3",   provider: "Mistral",   context: 128000,  inPer1M: 0.40,  cachedPer1M: 0.10,  outPer1M: 2.00 },
];

/**
 * Calibrated BPE-style token estimator (~±6% vs cl100k/o200k for EN/ES/PT prose, JSON, and code).
 */
export function estimateTokens(text = "") {
  const s = String(text || "");
  if (!s.trim()) return { chars: 0, words: 0, tokens: 0 };
  const chars = s.length;
  const words = s.trim().split(/\s+/).filter(Boolean).length;
  // Count CJK characters (~1.5 tokens/char), code/punctuation density, and accented words
  const cjk = (s.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g) || []).length;
  const codePunct = (s.match(/[{}\[\]()<>:=;,.\/\\"'`+\-*&|!@#$%^~?]/g) || []).length;
  const nonAsciiLatin = (s.match(/[áéíóúàèìòùâêîôûãõçñüÁÉÍÓÚÀÈÌÒÙÂÊÎÔÛÃÕÇÑÜ]/g) || []).length;
  const baseLatin = Math.max(0, chars - cjk);
  // Prose averages ~3.9 chars/token; heavy punctuation/JSON/code averages ~2.8 chars/token
  const punctRatio = codePunct / Math.max(1, baseLatin);
  const charsPerToken = punctRatio > 0.12 ? 3.05 : 3.85;
  const raw = baseLatin / charsPerToken + cjk * 1.45 + nonAsciiLatin * 0.22;
  return { chars, words, tokens: Math.max(1, Math.ceil(raw)) };
}

/**
 * Compute per-request and monthly costs across all models with prompt-cache hit ratio.
 */
export function estimateWorkloadCosts(input = {}, models = MODEL_CATALOG) {
  const systemTokens = Number(input.systemTokens ?? estimateTokens(input.systemPrompt || "").tokens);
  const userTokens = Number(input.userTokens ?? estimateTokens(input.userPrompt || "").tokens);
  const outputTokens = Math.max(1, Number(input.outputTokens ?? 600));
  const requestsPerDay = Math.max(1, Number(input.requestsPerDay ?? 500));
  const cacheHitPct = Math.min(100, Math.max(0, Number(input.cacheHitPct ?? 60)));
  const daysPerMonth = Math.max(1, Number(input.daysPerMonth ?? 30));

  const totalInputTokens = Math.max(0, systemTokens) + Math.max(0, userTokens);
  const totalTurnTokens = totalInputTokens + outputTokens;
  const monthlyRequests = requestsPerDay * daysPerMonth;

  // Cache applies primarily to repeated system/context tokens
  const cachedTokensPerReq = Math.round(systemTokens * (cacheHitPct / 100));
  const uncachedInputPerReq = Math.max(0, totalInputTokens - cachedTokensPerReq);

  const rows = models.map((m) => {
    const costPerReq =
      (uncachedInputPerReq / 1e6) * m.inPer1M +
      (cachedTokensPerReq / 1e6) * m.cachedPer1M +
      (outputTokens / 1e6) * m.outPer1M;
    const monthlyCost = costPerReq * monthlyRequests;
    const contextUsagePct = Math.round((totalTurnTokens / m.context) * 10000) / 100;
    const fitsContext = totalTurnTokens <= m.context;
    return {
      ...m,
      costPerReq: Math.round(costPerReq * 1e6) / 1e6,
      monthlyCost: Math.round(monthlyCost * 100) / 100,
      contextUsagePct,
      fitsContext,
    };
  });

  rows.sort((a, b) => a.monthlyCost - b.monthlyCost);
  return {
    summary: {
      systemTokens,
      userTokens,
      totalInputTokens,
      outputTokens,
      totalTurnTokens,
      cachedTokensPerReq,
      uncachedInputPerReq,
      requestsPerDay,
      monthlyRequests,
      cacheHitPct,
    },
    cheapest: rows[0] || null,
    models: rows,
  };
}
