#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROTOCOL_VERSION = "2024-11-05";
const SERVER_INFO = { name: "bullmodel-mcp", version: "1.0.0" };
const PRICE_URL = "https://www.bullmodel.com/assets/price-compare.json";
const CACHE_TTL_MS = 120_000;

let snapshotList = [];
try {
  snapshotList = JSON.parse(fs.readFileSync(path.join(__dirname, "snapshot.json"), "utf8"));
} catch {
  snapshotList = [];
}
const snapshotMeta = new Map(snapshotList.map((m) => [m.id, { name: m.name, ctx: m.ctx }]));

let cache = { at: 0, source: "snapshot", models: [] };

async function fetchJsonWithRetry(url, attempts = 2) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "bullmodel-mcp/1.0.0" },
        signal: AbortSignal.timeout(6_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 250 * (i + 1)));
    }
  }
  throw lastErr;
}

async function loadModels(force = false) {
  const now = Date.now();
  if (!force && cache.models.length > 0 && now - cache.at < CACHE_TTL_MS) {
    return { source: cache.source, models: cache.models };
  }
  try {
    const pc = await fetchJsonWithRetry(`${PRICE_URL}?t=${now}`);
    const list = [];
    for (const m of pc.models || []) {
      if (!m || !m.id || m.inStock === false) continue;
      const ourIn = Number(m.ourIn ?? 0);
      const ourOut = Number(m.ourOut ?? 0);
      if (ourIn <= 0 && ourOut <= 0) continue;
      const meta = snapshotMeta.get(m.id) || {};
      const isUnc =
        m.uncensored === true ||
        m.prov === "uncensored" ||
        /(uncensor|abliterat|heretic|dolphin|role-play)/i.test(m.id);
      list.push({
        id: m.id,
        name: meta.name || m.id,
        provider: m.prov || "other",
        inputPer1M: ourIn,
        outputPer1M: ourOut,
        cacheReadPer1M: m.cacheIn != null ? Number(m.cacheIn) : null,
        discountPct: m.disc != null ? Number(m.disc) : null,
        tps: m.tps != null ? Number(m.tps) : null,
        ttft: m.ttft != null ? Number(m.ttft) : null,
        context: Number(meta.ctx || 128000),
        uncensored: isUnc,
      });
    }
    if (list.length > 0) {
      cache = { at: now, source: "live", models: list };
      return { source: "live", models: list };
    }
  } catch {
    // fallback cleanly to bundled snapshot
  }
  const fallback = snapshotList.map((m) => ({
    id: m.id,
    name: m.name || m.id,
    provider: m.prov || "other",
    inputPer1M: Number(m.in),
    outputPer1M: Number(m.out),
    cacheReadPer1M: m.cache != null ? Number(m.cache) : null,
    discountPct: m.disc != null ? Number(m.disc) : null,
    tps: m.tps != null ? Number(m.tps) : null,
    ttft: m.ttft != null ? Number(m.ttft) : null,
    context: Number(m.ctx || 128000),
    uncensored: Boolean(m.unc),
  }));
  cache = { at: now, source: "snapshot", models: fallback };
  return { source: "snapshot", models: fallback };
}

function fmtUsd(v) {
  if (v == null || !Number.isFinite(v) || v <= 0) return "—";
  if (v < 0.01) return "$" + v.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
  if (v < 1) return "$" + v.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  return "$" + v.toFixed(2);
}

function fmtTokens(millions) {
  if (!Number.isFinite(millions) || millions <= 0) return "0";
  if (millions >= 1) return `${millions.toFixed(2)}M`;
  return `${Math.round(millions * 1000)}K`;
}

const TOOLS = [
  {
    name: "search_models",
    description:
      "Search and filter 244+ live in-stock AI models on BullModel (Claude, GPT, DeepSeek, Gemini, Mistral, Muse Ember & 27 uncensored models) with real-time per-1M token USD pricing and measured TPS.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Optional substring filter matching model id, name, or provider (e.g. 'deepseek', 'claude', 'mistral', 'uncensored').",
        },
        uncensored_only: {
          type: "boolean",
          description: "When true, return only uncensored / abliterated models.",
        },
        max_input_per_1m: {
          type: "number",
          description: "Maximum input price in USD per 1M tokens.",
        },
        min_tps: {
          type: "number",
          description: "Minimum measured generation speed in tokens/sec.",
        },
        sort_by: {
          type: "string",
          enum: ["cheapest", "fastest", "discount"],
          description: "Sort order: cheapest (input price asc), fastest (TPS desc), or discount.",
        },
        limit: {
          type: "integer",
          description: "Max results to return (default 15, max 50).",
        },
      },
    },
  },
  {
    name: "estimate_budget",
    description:
      "Estimate how many tokens a USD budget (default $1) purchases on a given BullModel model for both standard uncached chats and prefix-cached multi-turn agent/roleplay sessions.",
    inputSchema: {
      type: "object",
      properties: {
        model_id: {
          type: "string",
          description: "Exact model ID (e.g. 'deepseek-v4.1-flash-1017', 'muse-ember-1.1', 'claude-opus-4.6', 'abliteration-abliterated-model-large-flash-v2').",
        },
        budget_usd: {
          type: "number",
          description: "Budget in USD (default 1.0).",
        },
      },
      required: ["model_id"],
    },
  },
  {
    name: "list_highlights",
    description:
      "Return live curated highlights on BullModel across ultra-budget, highest throughput (tok/s), coding flagships, and the uncensored/abliterated pool.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_client_setup",
    description:
      "Generate ready-to-run configuration snippets for Claude Code, Codex CLI, OpenCode, DeepSeek Harness, SillyTavern, Cursor, or OpenAI Python SDK using BullModel's unified OpenAI & Anthropic gateway.",
    inputSchema: {
      type: "object",
      properties: {
        client: {
          type: "string",
          enum: ["claude-code", "codex", "opencode", "deepseek-harness", "sillytavern", "cursor", "python-openai"],
          description: "Target client or agent tool.",
        },
        model_id: {
          type: "string",
          description: "Optional model ID to prefill (defaults to 'deepseek-v4.1-flash-1017').",
        },
      },
      required: ["client"],
    },
  },
];

async function handleToolCall(name, args = {}) {
  if (name === "search_models") {
    const { source, models } = await loadModels();
    const q = String(args.query || "").trim().toLowerCase();
    const uncOnly = Boolean(args.uncensored_only);
    const maxIn = args.max_input_per_1m != null ? Number(args.max_input_per_1m) : null;
    const minTps = args.min_tps != null ? Number(args.min_tps) : null;
    const limit = Math.min(Math.max(1, Number(args.limit || 15)), 50);

    let res = models.filter((m) => {
      if (q && !m.id.toLowerCase().includes(q) && !m.name.toLowerCase().includes(q) && !m.provider.toLowerCase().includes(q)) {
        return false;
      }
      if (uncOnly && !m.uncensored) return false;
      if (maxIn != null && m.inputPer1M > maxIn) return false;
      if (minTps != null && (m.tps || 0) < minTps) return false;
      return true;
    });

    const sortBy = args.sort_by || "cheapest";
    if (sortBy === "fastest") {
      res.sort((a, b) => (b.tps || 0) - (a.tps || 0) || a.inputPer1M - b.inputPer1M);
    } else if (sortBy === "discount") {
      res.sort((a, b) => (b.discountPct || 0) - (a.discountPct || 0) || a.inputPer1M - b.inputPer1M);
    } else {
      res.sort((a, b) => a.inputPer1M - b.inputPer1M);
    }

    const slice = res.slice(0, limit);
    return {
      source,
      totalInStock: models.length,
      matched: res.length,
      returned: slice.length,
      models: slice,
      catalogUrl: "https://www.bullmodel.com/models/?utm_source=mcp&utm_medium=tool",
      getKeyUrl: "https://www.bullmodel.com/console/sign-in?utm_source=mcp&utm_medium=tool",
    };
  }

  if (name === "estimate_budget") {
    const { models } = await loadModels();
    const target = String(args.model_id || "").trim().toLowerCase();
    const budget = Math.max(0.01, Number(args.budget_usd || 1.0));
    const m =
      models.find((x) => x.id.toLowerCase() === target) ||
      models.find((x) => x.id.toLowerCase().includes(target));
    if (!m) {
      return {
        error: `Model '${args.model_id}' not found in live in-stock pool (${models.length} models). Use search_models first.`,
      };
    }
    const blendedUncached = (m.inputPer1M + m.outputPer1M) / 2;
    const uncachedMillions = blendedUncached > 0 ? budget / blendedUncached : 0;
    let cachedMillions = 0;
    if (m.cacheReadPer1M != null && m.cacheReadPer1M > 0) {
      // Assumes 4:1:1 cache-read : fresh-input : output ratio typical for agent / RP loops
      const blendedCachedPer6M = 4 * m.cacheReadPer1M + m.inputPer1M + m.outputPer1M;
      if (blendedCachedPer6M > 0) {
        cachedMillions = (budget / blendedCachedPer6M) * 6;
      }
    }
    return {
      model: m.id,
      budgetUsd: budget,
      ratesPer1MUsd: {
        input: m.inputPer1M,
        output: m.outputPer1M,
        cacheRead: m.cacheReadPer1M,
      },
      estimatedTokens: {
        standardChat: fmtTokens(uncachedMillions),
        withPrefixCache: cachedMillions > 0 ? fmtTokens(cachedMillions) : null,
      },
      speedTps: m.tps,
      contextWindow: m.context,
      getKeyUrl: "https://www.bullmodel.com/console/sign-in?utm_source=mcp&utm_medium=tool",
      discordTrialUrl: "https://discord.gg/7Ga5FXStjb",
    };
  }

  if (name === "list_highlights") {
    const { source, models } = await loadModels();
    const cheapest = [...models].sort((a, b) => a.inputPer1M - b.inputPer1M).slice(0, 5);
    const fastest = [...models].filter((m) => (m.tps || 0) > 0).sort((a, b) => (b.tps || 0) - (a.tps || 0)).slice(0, 5);
    const uncensored = models.filter((m) => m.uncensored).sort((a, b) => a.inputPer1M - b.inputPer1M).slice(0, 6);
    const coding = models.filter((m) => /(codex|claude-opus|claude-sonnet|deepseek-v4|gpt-6)/i.test(m.id)).slice(0, 6);
    return {
      source,
      totalInStock: models.length,
      totalUncensored: models.filter((m) => m.uncensored).length,
      ultraBudget: cheapest.map((m) => ({ id: m.id, in: fmtUsd(m.inputPer1M), out: fmtUsd(m.outputPer1M), tps: m.tps })),
      fastestThroughput: fastest.map((m) => ({ id: m.id, tps: m.tps, in: fmtUsd(m.inputPer1M), out: fmtUsd(m.outputPer1M) })),
      uncensoredPool: uncensored.map((m) => ({ id: m.id, in: fmtUsd(m.inputPer1M), out: fmtUsd(m.outputPer1M), ctx: m.context })),
      flagshipCoding: coding.map((m) => ({ id: m.id, in: fmtUsd(m.inputPer1M), out: fmtUsd(m.outputPer1M), tps: m.tps })),
      links: {
        modelsCatalog: "https://www.bullmodel.com/models/?utm_source=mcp&utm_medium=tool",
        uncensoredModels: "https://www.bullmodel.com/models/?group=uncensored&utm_source=mcp&utm_medium=tool",
        getKey: "https://www.bullmodel.com/console/sign-in?utm_source=mcp&utm_medium=tool",
        discordTrial: "https://discord.gg/7Ga5FXStjb",
      },
    };
  }

  if (name === "get_client_setup") {
    const client = String(args.client || "claude-code");
    const mid = String(args.model_id || (client === "sillytavern" ? "deepseek-v4-1-flash-1017-uncensored" : "deepseek-v4.1-flash-1017"));
    const snippets = {
      "claude-code": `export ANTHROPIC_BASE_URL="https://api.bullmodel.com"\nexport ANTHROPIC_AUTH_TOKEN="sk-your-bullmodel-key"\nexport ANTHROPIC_MODEL="${mid}"\nclaude`,
      codex: `export OPENAI_BASE_URL="https://api.bullmodel.com/v1"\nexport OPENAI_API_KEY="sk-your-bullmodel-key"\n# Model: ${mid}`,
      opencode: `export OPENAI_BASE_URL="https://api.bullmodel.com/v1"\nexport OPENAI_API_KEY="sk-your-bullmodel-key"\n# Select Custom OpenAI provider with model: ${mid}`,
      "deepseek-harness": `- id: llm-pi-ai\n  config:\n    provider: openai-completions\n    baseURL: https://api.bullmodel.com/v1\n    apiKeyEnv: BULLMODEL_API_KEY\n    model: ${mid}`,
      sillytavern: `API: Chat Completion (OpenAI)\nSource: Custom (OpenAI-compatible)\nCustom Endpoint: https://api.bullmodel.com/v1\nCustom Model: ${mid}\nUncensored Models: https://www.bullmodel.com/models/?group=uncensored&utm_source=mcp&utm_medium=tool`,
      cursor: `OpenAI Base URL Override: https://api.bullmodel.com/v1\nAPI Key: sk-your-bullmodel-key\nCustom Model: ${mid}`,
      "python-openai": `from openai import OpenAI\n\nclient = OpenAI(base_url="https://api.bullmodel.com/v1", api_key="sk-your-bullmodel-key")\nresp = client.chat.completions.create(model="${mid}", messages=[{"role": "user", "content": "Hello!"}])\nprint(resp.choices[0].message.content)`,
    };
    return {
      client,
      model: mid,
      endpoints: {
        openaiBaseUrl: "https://api.bullmodel.com/v1",
        anthropicBaseUrl: "https://api.bullmodel.com",
      },
      snippet: snippets[client] || snippets["claude-code"],
      docsUrl: "https://www.bullmodel.com/docs/?utm_source=mcp&utm_medium=tool",
      getKeyUrl: "https://www.bullmodel.com/console/sign-in?utm_source=mcp&utm_medium=tool",
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", async (line) => {
  const raw = line.trim();
  if (!raw) return;
  let req;
  try {
    req = JSON.parse(raw);
  } catch {
    return;
  }
  const { id, method, params } = req;
  if (id === undefined || id === null) {
    return;
  }
  try {
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      });
    } else if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
    } else if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    } else if (method === "tools/call") {
      const resultObj = await handleToolCall(params?.name, params?.arguments || {});
      send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(resultObj, null, 2) }],
        },
      });
    } else {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    send({
      jsonrpc: "2.0",
      id,
      result: {
        isError: true,
        content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }],
      },
    });
  }
});
