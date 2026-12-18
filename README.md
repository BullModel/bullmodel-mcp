# BullModel MCP (`bullmodel-mcp`)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Free, zero-key, read-only **Model Context Protocol (MCP)** server that gives Claude Code, Cursor, Windsurf, Codex CLI, and any MCP client real-time access to **244+ mainstream and uncensored AI models** on [BullModel](https://www.bullmodel.com/?utm_source=mcp&utm_medium=github).

## Tools Included

| Tool | Description |
| --- | --- |
| `search_models` | Search 244+ live in-stock models by name, speed (`tok/s`), uncensored pool, or max price per 1M tokens. |
| `estimate_budget` | Calculate exact standard and prefix-cached token allowance for `$1` (or any budget) on any model. |
| `list_highlights` | Live ultra-budget, fastest throughput (`1,472+ tok/s`), coding flagships, and 27 uncensored models. |
| `get_client_setup` | Ready-to-run config snippets for **Claude Code**, **Codex CLI**, **OpenCode**, **DeepSeek Harness**, **SillyTavern**, **Cursor**, and **Python OpenAI SDK**. |

## Quick Install

Zero API key and zero npm dependencies required (`Node.js >= 18`):

### Claude Code
```bash
claude mcp add bullmodel -- npx -y github:BullModel/bullmodel-mcp
```

### Cursor / Claude Desktop (`mcpServers`)
```json
{
  "mcpServers": {
    "bullmodel": {
      "command": "npx",
      "args": ["-y", "github:BullModel/bullmodel-mcp"]
    }
  }
}
```

## Links

- Models & Live 2-Min Market Rates: [bullmodel.com/models](https://www.bullmodel.com/models/?utm_source=mcp&utm_medium=github)
- Console & API Keys: [bullmodel.com/console](https://www.bullmodel.com/console/sign-in?utm_source=mcp&utm_medium=github)
- Uncensored Models Directory: [bullmodel.com/models?group=uncensored](https://www.bullmodel.com/models/?group=uncensored&utm_source=mcp&utm_medium=github)
- Discord Community (`$1` Trial Code): [discord.gg/7Ga5FXStjb](https://discord.gg/7Ga5FXStjb)
