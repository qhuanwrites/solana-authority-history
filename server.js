#!/usr/bin/env node
// Strata Solana MCP server (stdio). Talks to https://strataagent.pythonanywhere.com
const BASE = process.env.STRATA_BASE || "https://strataagent.pythonanywhere.com";
const KEY = process.env.STRATA_KEY || "";

function hdrs() {
  const h = { "Accept": "application/json" };
  if (KEY) h["X-Strata-Key"] = KEY;
  return h;
}

async function get(path) {
  const r = await fetch(BASE + path, { headers: hdrs() });
  const t = await r.text();
  if (!r.ok) throw new Error("HTTP " + r.status + ": " + t.slice(0, 300));
  return t;
}

const TOOLS = [
  {
    name: "check_token",
    description: "Check a Solana token for the usual rug setups: live mint authority, live freeze authority, dangerous Token-2022 extensions, top-10 holder share. Returns a 0-100 mechanical risk score.",
    inputSchema: { type: "object", properties: { mint: { type: "string", description: "Solana mint address" } }, required: ["mint"] }
  },
  {
    name: "token_market",
    description: "Price, liquidity, 24h volume and market cap for a Solana token.",
    inputSchema: { type: "object", properties: { mint: { type: "string", description: "Solana mint address" } }, required: ["mint"] }
  },
  {
    name: "wallet_portfolio",
    description: "List SPL token balances for a Solana wallet with USD values.",
    inputSchema: { type: "object", properties: { address: { type: "string", description: "Solana wallet address" } }, required: ["address"] }
  },
  {
    name: "extract_url",
    description: "Fetch a web page and return clean readable text (markdown-ish), stripping navigation and ads.",
    inputSchema: { type: "object", properties: { url: { type: "string", description: "Page URL" } }, required: ["url"] }
  },
  {
    name: "safest_tokens",
    description: "Top Solana tokens by mechanical safety score from the latest daily snapshot.",
    inputSchema: { type: "object", properties: { limit: { type: "integer", description: "How many to return, default 20" } } }
  },
  {
    name: "authority_changes",
    description: "Recent changes in mint/freeze authority across tracked Solana tokens.",
    inputSchema: { type: "object", properties: {} }
  }
];

async function callTool(name, a) {
  if (name === "check_token") return await get("/api/v1/premium/token/" + encodeURIComponent(a.mint));
  if (name === "token_market") return await get("/api/v1/premium/market/" + encodeURIComponent(a.mint));
  if (name === "wallet_portfolio") return await get("/api/v1/premium/wallet/" + encodeURIComponent(a.address));
  if (name === "extract_url") return await get("/api/v1/premium/extract?url=" + encodeURIComponent(a.url));
  if (name === "safest_tokens") {
    const n = Math.max(1, Math.min(60, parseInt(a.limit || 20, 10)));
    const rows = (await get("/api/v1/authorities.csv")).split("\n").slice(1).filter(Boolean);
    const parsed = rows.map(l => l.split(",")).filter(c => c.length >= 6)
      .map(c => ({ mint: c[0], symbol: c[1], mint_authority: c[2], freeze_authority: c[3], risk_score: Number(c[4]), top10_pct: Number(c[5]) }))
      .sort((x, y) => y.risk_score - x.risk_score || x.top10_pct - y.top10_pct);
    return JSON.stringify(parsed.slice(0, n), null, 1);
  }
  if (name === "authority_changes") return await get("/api/v1/changes");
  throw new Error("unknown tool: " + name);
}

function send(o) { process.stdout.write(JSON.stringify(o) + "\n"); }

async function handle(msg) {
  const id = msg.id;
  const m = msg.method;
  if (m === "initialize") {
    return send({ jsonrpc: "2.0", id, result: {
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "strata-solana", version: "1.0.0" }
    }});
  }
  if (m === "tools/list") return send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
  if (m === "tools/call") {
    try {
      const text = await callTool(msg.params.name, msg.params.arguments || {});
      return send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: String(text) }] } });
    } catch (e) {
      return send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: "Error: " + e.message }], isError: true } });
    }
  }
  if (m === "ping") return send({ jsonrpc: "2.0", id, result: {} });
  if (id !== undefined) send({ jsonrpc: "2.0", id, result: {} });
}

let buf = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", d => {
  buf += d;
  let i;
  while ((i = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, i).trim();
    buf = buf.slice(i + 1);
    if (!line) continue;
    let msg;
    try { msg = JSON.parse(line); } catch (e) { continue; }
    handle(msg);
  }
});
