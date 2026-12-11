import test from "node:test";
import assert from "node:assert/strict";
import { estimateTokens, estimateWorkloadCosts, MODEL_CATALOG } from "./calc.mjs";

test("estimateTokens returns reasonable BPE token count for prose and JSON", () => {
  const prose = estimateTokens("Explain how prompt caching reduces monthly LLM API spend for a customer support bot.");
  assert.ok(prose.tokens >= 14 && prose.tokens <= 28);
  const code = estimateTokens('{"role":"system","tools":[{"name":"search","args":{"q":"test"}}]}');
  assert.ok(code.tokens >= 18);
});

test("estimateWorkloadCosts applies prompt caching discount and sorts cheapest first", () => {
  const noCache = estimateWorkloadCosts({ systemTokens: 4000, userTokens: 500, outputTokens: 500, requestsPerDay: 1000, cacheHitPct: 0 });
  const withCache = estimateWorkloadCosts({ systemTokens: 4000, userTokens: 500, outputTokens: 500, requestsPerDay: 1000, cacheHitPct: 80 });
  assert.equal(noCache.models.length, MODEL_CATALOG.length);
  assert.ok(withCache.cheapest.monthlyCost < noCache.cheapest.monthlyCost);
  assert.ok(withCache.models[0].monthlyCost <= withCache.models[withCache.models.length - 1].monthlyCost);
});

test("detects context window overflow cleanly", () => {
  const huge = estimateWorkloadCosts({ systemTokens: 150000, userTokens: 10000, outputTokens: 4000 });
  const m128 = huge.models.find((m) => m.context === 128000);
  const m1M = huge.models.find((m) => m.context >= 1000000);
  assert.equal(m128.fitsContext, false);
  assert.equal(m1M.fitsContext, true);
});
