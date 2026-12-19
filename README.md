# BullModel MCP Server (`bullmodel-mcp`)

[![npm version](https://img.shields.io/npm/v/bullmodel-mcp?color=cb3837)](https://www.npmjs.com/package/bullmodel-mcp)
[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.BullModel%2Fbullmodel--mcp-1f6feb)](https://registry.modelcontextprotocol.io/v0/servers?search=bullmodel)
[![BullModel/bullmodel-mcp MCP server](https://glama.ai/mcp/servers/BullModel/bullmodel-mcp/badges/score.svg)](https://glama.ai/mcp/servers/BullModel/bullmodel-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js >= 18](https://img.shields.io/badge/Node.js-%3E%3D18-brightgreen.svg)](package.json)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-success.svg)](package.json)

![BullModel Unified AI Gateway — 240+ Models, One API](https://www.bullmodel.com/share.jpg)

Official, read-only, zero-API-key **Model Context Protocol (MCP)** server for [BullModel](https://www.bullmodel.com/?utm_source=mcp&utm_medium=github). Query real-time token pricing, prefix-cache read rates, and measured throughput (`tok/s`) across **220+ live AI models** (Anthropic Claude, OpenAI GPT/Codex, DeepSeek, Google Gemini, Mistral, Qwen), simulate `$1` token budgets, and generate ready-to-run client configurations directly inside your coding agent.

- **npm Package**: [npmjs.com/package/bullmodel-mcp](https://www.npmjs.com/package/bullmodel-mcp) (`npx -y bullmodel-mcp`)
- **Official MCP Registry**: [`io.github.BullModel/bullmodel-mcp`](https://registry.modelcontextprotocol.io/v0/servers?search=bullmodel)
- **VS Code / Cursor Companion**: [VS Code Marketplace (`BullModel.bullmodel-gateway`)](https://marketplace.visualstudio.com/items?itemName=BullModel.bullmodel-gateway) · [OpenVSX](https://open-vsx.org/extension/BullModel/bullmodel-gateway)

---

## Glama Directory & Online Inspector

Browse tool schemas, inspect the automated quality audit, or test tools interactively before installing via [Glama MCP Directory](https://glama.ai/mcp/servers/BullModel/bullmodel-mcp):

- **Server Listing**: [glama.ai/mcp/servers/BullModel/bullmodel-mcp](https://glama.ai/mcp/servers/BullModel/bullmodel-mcp)
- **Live Tool Schema & Quality Audit**: [glama.ai/mcp/servers/BullModel/bullmodel-mcp/score](https://glama.ai/mcp/servers/BullModel/bullmodel-mcp/score)
- **Browser Testing**: Run and inspect the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

---

## Architecture & Privacy Guarantees

- **Zero API Key Required**: Querying pricing, budgets, and configuration templates does not require an account or credential.
- **100% Read-Only & Zero Telemetry**: All tools run locally over `stdio` (`readOnlyHint: true`). No prompts, code, or usage telemetry are sent to external servers.
- **Live Feed + Offline Fallback**: Fetches public market data from `https://www.bullmodel.com/assets/price-compare.json` (`120s` in-memory TTL cache, `6s` request timeout, automatic retry) and falls back gracefully to the bundled `src/snapshot.json` when offline.
- **Zero Runtime Dependencies**: Built exclusively on Node.js built-in modules (`node:fs`, `node:path`, `node:readline`, `node:url`). Requires Node.js `>= 18`.

---

## Installation

### Claude Code CLI

```bash
claude mcp add bullmodel -- npx -y bullmodel-mcp
```

### Cursor / Claude Desktop / Windsurf (`mcpServers`)

Add the following entry to `.cursor/mcp.json`, `claude_desktop_config.json`, or your MCP client config:

```json
{
  "mcpServers": {
    "bullmodel": {
      "command": "npx",
      "args": ["-y", "bullmodel-mcp"]
    }
  }
}
```

### Codex CLI (`~/.codex/config.toml`)

```toml
[mcp_servers.bullmodel]
command = "npx"
args = ["-y", "bullmodel-mcp"]
```

### Docker (Isolated Non-Root Container)

```bash
docker build -t bullmodel-mcp https://github.com/BullModel/bullmodel-mcp.git
docker run -i --rm bullmodel-mcp
```

---

## Tool Reference

| Tool | Read-Only | Purpose |
| --- | --- | --- |
| `search_models` | Yes | Filter 220+ live models by substring, max input price, or minimum measured TPS; sort by cheapest, fastest, or highest discount. |
| `estimate_budget` | Yes | Estimate total token runway for a USD budget (default `$1.00`), comparing standard uncached chat vs. 4:1:1 prefix-cached agent loops. |
| `list_highlights` | Yes | Snapshot of ultra-budget models, highest-throughput deployments (`tok/s`), coding flagships, and `1M+` context models. |
| `get_client_setup` | Yes | Generate exact base URLs, env exports, or IDE config snippets for Claude Code, Codex CLI, OpenCode, Cline, Roo Code, DeepSeek Harness, Cursor, and Python OpenAI SDK. |

### 1. `search_models`

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `query` | `string` | `""` | Substring match against `id`, `name`, or `provider` (e.g., `deepseek`, `claude`, `codex`, `qwen`). |
| `uncensored_only` | `boolean` | `false` | Filter to open-weight / uncensored deployments only. |
| `max_input_per_1m` | `number` | — | Maximum input price in USD per `1M` tokens. |
| `min_tps` | `number` | — | Minimum measured output speed (`tokens/sec`). |
| `sort_by` | `enum` | `"cheapest"` | `"cheapest"`, `"fastest"`, or `"discount"`. |
| `limit` | `integer` | `15` | Number of records returned (`1–50`). |

### 2. `estimate_budget`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `model_id` | `string` | Yes | Exact or partial model identifier (e.g., `deepseek-v4.1-flash-1017`). |
| `budget_usd` | `number` | No (`1.0`) | Budget in USD (`>= 0.01`) to simulate token consumption. |

<details>
<summary>Example output (sample snapshot from <code>estimate_budget({ model_id: "deepseek-v4.1-flash-1017", budget_usd: 1 })</code>; live rates vary by 2-min sync)</summary>

```json
{
  "source": "live",
  "model": "deepseek-v4.1-flash-1017",
  "budgetUsd": 1,
  "ratesPer1MUsd": {
    "input": 0.0057,
    "output": 0.026508,
    "cacheRead": 0.000115
  },
  "estimatedTokens": {
    "standardChat": "62.10M",
    "withPrefixCache": "183.67M"
  },
  "speedTps": 180.3,
  "ttftSec": 3.04,
  "contextWindow": 1048576
}
```

</details>

### 3. `list_highlights`

Takes no parameters (`{}`) and returns `ultraBudget`, `fastestThroughput`, `codingFlagships`, and `totalLongContext1M`.

### 4. `get_client_setup`

| Parameter | Type | Required | Allowed Values |
| --- | --- | --- | --- |
| `client` | `string` | Yes | `claude-code`, `codex`, `opencode`, `deepseek-harness`, `cline`, `roo-code`, `cursor`, `python-openai` |
| `model_id` | `string` | No | Any valid BullModel ID (defaults to `claude-sonnet-5.5` for Claude Code, `deepseek-v4.1-flash-1017` otherwise). |

---

## Verification & Local Development

Run the built-in JSON-RPC stdio integration suite (covers `initialize`, `ping`, `tools/list`, schema annotations, all 4 tools, error handling, and domain leak assertions):

```bash
git clone https://github.com/BullModel/bullmodel-mcp.git
cd bullmodel-mcp
npm test
```

---

## Links

- **Live Model Directory & Market Rates**: [bullmodel.com/models](https://www.bullmodel.com/models/?utm_source=mcp&utm_medium=github)
- **Live Pricing Comparison & Speed Benchmarks**: [bullmodel.com/compare](https://www.bullmodel.com/compare/) · [bullmodel.com/benchmarks](https://www.bullmodel.com/benchmarks/)
- **Developer & Agent Documentation**: [bullmodel.com/docs](https://www.bullmodel.com/docs/?utm_source=mcp&utm_medium=github)
- **Console & API Keys (GitHub / Google / Email)**: [bullmodel.com/console](https://www.bullmodel.com/console/sign-in?utm_source=mcp&utm_medium=github)
- **Python / `uvx` MCP Server**: [BullModel/bullmodel-mcp-py](https://github.com/BullModel/bullmodel-mcp-py)
- **n8n Community Node**: [BullModel/n8n-nodes-bullmodel](https://github.com/BullModel/n8n-nodes-bullmodel)
- **VS Code / Cursor Companion Extension**: [BullModel/bullmodel-vscode](https://github.com/BullModel/bullmodel-vscode)
- **Discord Community (`$1` Trial Code)**: [discord.gg/7Ga5FXStjb](https://discord.gg/7Ga5FXStjb)
