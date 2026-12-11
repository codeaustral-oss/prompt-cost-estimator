# LLM Prompt Token Counter & Multi-Model API Cost Estimator

[![CI](https://github.com/codeaustral-oss/prompt-cost-estimator/actions/workflows/ci.yml/badge.svg)](https://github.com/codeaustral-oss/prompt-cost-estimator/actions/workflows/ci.yml)

**Live Estimator (EN / PT / ES):** https://codeaustral-oss.github.io/prompt-cost-estimator/

Zero-dependency JavaScript ES module and browser calculator to estimate BPE token counts locally, visualize context-window utilization, and compare monthly LLM API budgets (with prompt caching) across 10 leading models.

## Features

- **100% Client-Side Token Estimator:** Calibrated for English, Portuguese, Spanish, code/JSON punctuation density, and CJK text without sending prompts to any server.
- **Prompt Caching Math:** Separates cached system/context tokens from uncached user tokens so you see real production API savings.
- **10-Model Side-by-Side Comparison:** Compares **Gemini 2.5 Flash/Pro**, **Claude Haiku 4.5 / Sonnet 4.6**, **GPT-5 / GPT-4.1 mini**, **DeepSeek V3.2**, **Llama 4 Scout**, **Qwen 3 72B**, and **Mistral Medium 3**, sorted by monthly cost with one-click Markdown & JSON export.

## JavaScript Library Usage

```js
import { estimateTokens, estimateWorkloadCosts } from "./calc.mjs";

const tokens = estimateTokens("Summarize this quarterly report in 5 bullets.");
const report = estimateWorkloadCosts({
  systemTokens: 3000,
  userTokens: tokens.tokens,
  outputTokens: 500,
  requestsPerDay: 1000,
  cacheHitPct: 75,
});

console.log(report.cheapest);
```

## Run Unit Tests

```bash
node --test
```

## Related

- Learn practical prompt engineering, Claude, Gemini, and AI workflows in Portuguese and Spanish at **[Aulas de IA](https://aulasdeia.com/)** (Português) and **[Aulas de IA en Español](https://aulasdeia.com/es)**.

## License

MIT © [CodeAustral](https://codeaustral.com/)
