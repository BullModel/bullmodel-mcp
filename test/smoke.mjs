import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverPath = path.resolve(__dirname, "..", "src", "index.mjs");

const child = spawn(process.execPath, [serverPath], { stdio: ["pipe", "pipe", "pipe"] });
const rl = readline.createInterface({ input: child.stdout });
const pending = new Map();

rl.on("line", (line) => {
  const msg = JSON.parse(line);
  if (msg.id != null && pending.has(msg.id)) {
    const { resolve } = pending.get(msg.id);
    pending.delete(msg.id);
    resolve(msg);
  }
});

let seq = 1;
function rpc(method, params = {}) {
  const id = seq++;
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Timeout on ${method}`)), 15000);
    pending.set(id, {
      resolve: (msg) => {
        clearTimeout(t);
        resolve(msg);
      },
    });
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
}

try {
  const init = await rpc("initialize", {
    protocolVersion: "2024-11-05",
    clientInfo: { name: "smoke", version: "1.1.0" },
    capabilities: {},
  });
  assert.equal(init.result.serverInfo.name, "bullmodel-mcp");
  assert.equal(init.result.serverInfo.version, "1.1.0");
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

  const ping = await rpc("ping");
  assert.deepEqual(ping.result, {});

  const list = await rpc("tools/list");
  assert.equal(list.result.tools.length, 4);
  for (const t of list.result.tools) {
    assert.equal(t.annotations?.readOnlyHint, true, `Expected readOnlyHint on ${t.name}`);
  }

  const sRes = await rpc("tools/call", { name: "search_models", arguments: { query: "deepseek-v4.1-flash-1017", limit: 5 } });
  assert.ok(!sRes.result.isError, `search_models error: ${sRes.result.content[0].text}`);
  const sJson = JSON.parse(sRes.result.content[0].text);
  assert.ok(sJson.totalInStock >= 200, `Expected >=200 in stock, got ${sJson.totalInStock}`);
  assert.ok(sJson.models.some((m) => m.id === "deepseek-v4.1-flash-1017"));

  const bRes = await rpc("tools/call", { name: "estimate_budget", arguments: { model_id: "deepseek-v4.1-flash-1017", budget_usd: 1 } });
  assert.ok(!bRes.result.isError, `estimate_budget error: ${bRes.result.content[0].text}`);
  const bJson = JSON.parse(bRes.result.content[0].text);
  assert.ok(bJson.estimatedTokens.standardChat);
  assert.ok(bJson.estimatedTokens.withPrefixCache);

  const hRes = await rpc("tools/call", { name: "list_highlights", arguments: {} });
  assert.ok(!hRes.result.isError, `list_highlights error: ${hRes.result.content[0].text}`);
  const hJson = JSON.parse(hRes.result.content[0].text);
  assert.ok(hJson.codingFlagships.length > 0);
  assert.ok(hJson.ultraBudget.length > 0);

  const cRes = await rpc("tools/call", { name: "get_client_setup", arguments: { client: "cline" } });
  assert.ok(!cRes.result.isError, `get_client_setup error: ${cRes.result.content[0].text}`);
  const cJson = JSON.parse(cRes.result.content[0].text);
  assert.ok(cJson.snippet.includes("https://api.bullmodel.com/v1"));

  const errRes = await rpc("tools/call", { name: "get_client_setup", arguments: { client: "invalid-client" } });
  assert.equal(errRes.result.isError, true);

  const dump = JSON.stringify([sJson, bJson, hJson, cJson]).toLowerCase();
  assert.ok(!dump.includes("bullcloud"), "Unexpected internal domain");
  assert.ok(!dump.includes("sillytavern"), "Unexpected stale reference");
  assert.ok(cJson.getKeyUrl.includes("utm_source=mcp"), "Missing UTM attribution");
  console.log("[SMOKE TEST PASSED]", { source: sJson.source, totalInStock: sJson.totalInStock, codingCount: hJson.codingFlagships.length });
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  child.kill();
}
