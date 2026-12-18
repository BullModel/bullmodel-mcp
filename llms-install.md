# Installing BullModel MCP Server in Cline / Roo Code / Cursor

`bullmodel-mcp` is a **zero-API-key, read-only** stdio MCP server that requires Node.js >= 18 (`node` / `npx`) and runs cleanly with zero environment variables or secrets.

## Option A — Recommended (`npx` via npm)

Add to your MCP settings (`cline_mcp_settings.json`, `~/.cursor/mcp.json`, or VS Code `.vscode/mcp.json`):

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

## Option B — Direct GitHub Runner or Local Clone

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

Or clone locally:

```bash
git clone https://github.com/BullModel/bullmodel-mcp.git
cd bullmodel-mcp
node test/smoke.mjs
```

Then register `"command": "node"` with `"args": ["/ABS/PATH/TO/bullmodel-mcp/src/index.mjs"]`.

## Helpful Links
- Live Catalog: https://www.bullmodel.com/models/?utm_source=cline&utm_medium=marketplace
- Get API Key (+10% first-deposit bonus on $10+): https://www.bullmodel.com/console/sign-in?utm_source=cline&utm_medium=marketplace
- $1 Trial Code (Discord): https://discord.gg/7Ga5FXStjb
