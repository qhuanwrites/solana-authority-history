#!/usr/bin/env node
// Strata Solana CLI: quick token checks from the terminal.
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

async function main() {
  const [cmd, arg] = process.argv.slice(2);
  if (!cmd || cmd === "-h" || cmd === "--help") {
    console.log(`strata-solana — Solana token checks from the terminal

  strata-solana check <mint>      risk score, authorities, top-10 share
  strata-solana market <mint>     price, liquidity, 24h volume
  strata-solana wallet <address>  SPL balances with USD values
  strata-solana extract <url>     clean readable text from a web page
  strata-solana safest [n]        safest tokens by mechanical score (default 20)
  strata-solana changes           recent authority changes

Free tier: 200 calls/day with a key from ${BASE}/get-key
Set STRATA_KEY to use it. Docs: ${BASE}/pricing`);
    return;
  }
  let out;
  if (cmd === "check") out = await get("/api/v1/premium/token/" + encodeURIComponent(arg));
  else if (cmd === "market") out = await get("/api/v1/premium/market/" + encodeURIComponent(arg));
  else if (cmd === "wallet") out = await get("/api/v1/premium/wallet/" + encodeURIComponent(arg));
  else if (cmd === "extract") out = await get("/api/v1/premium/extract?url=" + encodeURIComponent(arg));
  else if (cmd === "changes") out = await get("/api/v1/changes");
  else if (cmd === "safest") {
    const n = Math.max(1, Math.min(60, parseInt(arg || "20", 10)));
    const rows = (await get("/api/v1/authorities.csv")).split("\n").slice(1).filter(Boolean);
    const parsed = rows.map(l => l.split(",")).filter(c => c.length >= 6)
      .map(c => ({ symbol: c[1], risk_score: Number(c[4]), top10_pct: Number(c[5]) }))
      .sort((x, y) => y.risk_score - x.risk_score || x.top10_pct - y.top10_pct);
    out = JSON.stringify(parsed.slice(0, n), null, 1);
  } else {
    console.error("unknown command: " + cmd + " (try --help)");
    process.exit(1);
  }
  console.log(out);
}

main().catch(e => { console.error("Error: " + e.message); process.exit(1); });
