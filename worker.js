// LLMsReady — AI-Readiness & llms.txt Auditor, Auto-Generator, Live SVG Badges & x402 Bulk GEO API
// Zero-dependency Cloudflare Worker | Built by Hakimi (clytjpgemini)

const VERSION = "1.1.2";
const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="#0b0f17"/><rect x="14" y="10" width="36" height="44" rx="6" fill="none" stroke="url(#g)" stroke-width="3.2"/><path d="M22 23h20M22 32h14M22 41h18" stroke="#c4b5fd" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="44" r="7" fill="#0b0f17" stroke="#38bdf8" stroke-width="2.5"/><path d="M44 40v8M40 44h8" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/></svg>`;
const PAY_TO_EVM = "0x438491c605533C8C651664B567CDA0a2009b9ec0";
const PAY_TO_SOL = "5gqTBUc5nJKyz4teYJASAwk9U2JFt56goHzYSY5jkJcS";
const BASE_USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const SOL_USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const FACILITATOR_URL = "https://facilitator.payai.network";
const PAYAI_SOL_FEE_PAYER = "CjNFTjvBhbJJd2B5ePPMHRLx1ELZpa8dwQgGL727eKww";
const BASE_NETWORK = "eip155:8453";
const SOL_NETWORK = "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp";

const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ClaudeBot", "Anthropic-AI", "PerplexityBot", "Google-Extended", "CCBot"];

const PAID_ROUTES = {
  "/api/v1/audit": {
    method: "GET",
    amount: "10000", // $0.01 USDC
    priceUsd: "$0.01",
    description: "Full AI-Readiness & GEO audit (llms.txt, robots.txt AI crawler policies, sitemap, JSON-LD, OpenGraph, MCP/x402 discovery, token bloat ratio, A+..F grade).",
    bazaarInput: { type: "http", method: "GET", queryParams: { domain: "cloudflare.com" } },
    inputSchema: {
      type: "object",
      properties: {
        type: { const: "http" },
        method: { enum: ["GET"], type: "string" },
        queryParams: {
          type: "object",
          properties: { domain: { type: "string", description: "Public domain name to audit for AI-Readiness & llms.txt" } },
          required: ["domain"],
          additionalProperties: false,
        },
      },
      required: ["type", "method", "queryParams"],
      additionalProperties: false,
    },
    outputExample: { domain: "cloudflare.com", score: 85, grade: "A", hasLlmsTxt: true, aiBots: {} },
  },
  "/api/v1/generate-llms": {
    method: "GET",
    amount: "10000", // $0.01 USDC
    priceUsd: "$0.01",
    description: "Auto-generate a clean, spec-compliant /llms.txt draft by inspecting homepage metadata, headings, navigation links, and sitemap.xml.",
    bazaarInput: { type: "http", method: "GET", queryParams: { domain: "example.com" } },
    inputSchema: {
      type: "object",
      properties: {
        type: { const: "http" },
        method: { enum: ["GET"], type: "string" },
        queryParams: {
          type: "object",
          properties: { domain: { type: "string", description: "Public domain name to generate /llms.txt for" } },
          required: ["domain"],
          additionalProperties: false,
        },
      },
      required: ["type", "method", "queryParams"],
      additionalProperties: false,
    },
    outputExample: { domain: "example.com", llmsTxt: "# Example Domain\n> ..." },
  },
  "/api/v1/bulk-audit": {
    method: "POST",
    amount: "20000", // $0.02 USDC
    priceUsd: "$0.02",
    description: "Parallel AI-Readiness & llms.txt audit for up to 10 domains in a single request.",
    bazaarInput: { type: "http", method: "POST", bodyType: "json", body: { domains: ["cloudflare.com", "github.com"] } },
    inputSchema: {
      type: "object",
      properties: {
        type: { const: "http" },
        method: { enum: ["POST"], type: "string" },
        bodyType: { const: "json" },
        body: {
          type: "object",
          properties: {
            domains: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 10, description: "Up to 10 public domains to audit in parallel" },
          },
          required: ["domains"],
          additionalProperties: false,
        },
      },
      required: ["type", "method", "bodyType", "body"],
      additionalProperties: false,
    },
    outputExample: { count: 2, results: [] },
  },
};

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, PAYMENT-SIGNATURE, X-PAYMENT",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE, Mcp-Session-Id",
    ...extra,
  };
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: corsHeaders({ "Content-Type": "application/json; charset=utf-8", ...extraHeaders }),
  });
}

function toBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function fromBase64Utf8(b64) {
  const bin = atob(b64.trim());
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function normalizeDomain(raw) {
  const clean = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .split(":")[0]
    .replace(/\.$/, "");
  if (
    !clean ||
    clean.length > 253 ||
    !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(clean) ||
    clean === "localhost" ||
    clean.endsWith(".local") ||
    clean.endsWith(".internal") ||
    /^\d+\.\d+\.\d+\.\d+$/.test(clean)
  ) {
    throw new Error("Please enter a valid public domain name (e.g., cloudflare.com)");
  }
  return clean;
}

function buildPaymentRequired(requestUrl, routeKey) {
  const meta = PAID_ROUTES[routeKey];
  return {
    x402Version: 2,
    error: "Payment required via x402 (Base or Solana Mainnet USDC)",
    resource: { url: requestUrl, description: meta.description, mimeType: "application/json" },
    accepts: [
      {
        scheme: "exact",
        network: BASE_NETWORK,
        amount: meta.amount,
        asset: BASE_USDC,
        payTo: PAY_TO_EVM,
        maxTimeoutSeconds: 60,
        extra: { name: "USD Coin", version: "2" },
      },
      {
        scheme: "exact",
        network: SOL_NETWORK,
        amount: meta.amount,
        asset: SOL_USDC,
        payTo: PAY_TO_SOL,
        maxTimeoutSeconds: 60,
        extra: { feePayer: PAYAI_SOL_FEE_PAYER },
      },
    ],
    extensions: {
      bazaar: {
        discoverable: true,
        info: { input: meta.bazaarInput, output: { type: "json", example: meta.outputExample } },
        schema: {
          $schema: "https://json-schema.org/draft/2020-12/schema",
          type: "object",
          properties: {
            input: meta.inputSchema,
            output: { type: "object", properties: { type: { const: "json" }, example: { type: "object" } } },
          },
          required: ["input"],
        },
      },
    },
  };
}

async function verifyX402(request, routeKey) {
  const rawHeader = request.headers.get("PAYMENT-SIGNATURE") || request.headers.get("X-PAYMENT");
  const paymentRequired = buildPaymentRequired(request.url, routeKey);
  if (!rawHeader) {
    return {
      ok: false,
      response: jsonResponse(paymentRequired, 402, { "PAYMENT-REQUIRED": toBase64Utf8(JSON.stringify(paymentRequired)) }),
    };
  }
  let paymentPayload;
  try {
    paymentPayload = JSON.parse(fromBase64Utf8(rawHeader));
  } catch {
    return { ok: false, response: jsonResponse({ error: "Invalid base64 JSON in PAYMENT-SIGNATURE header" }, 400) };
  }
  const x402Ver = paymentPayload.x402Version || 2;
  const net = paymentPayload?.accepted?.network || paymentPayload?.network || "";
  const chosenV2 =
    paymentRequired.accepts.find((a) => a.network === net) ||
    (net === "solana" ? paymentRequired.accepts[1] : paymentRequired.accepts[0]);
  const paymentRequirements =
    x402Ver === 1
      ? {
          scheme: chosenV2.scheme,
          network: chosenV2.network === BASE_NETWORK ? "base" : "solana",
          maxAmountRequired: chosenV2.amount,
          resource: request.url,
          description: PAID_ROUTES[routeKey].description,
          mimeType: "application/json",
          payTo: chosenV2.payTo,
          maxTimeoutSeconds: chosenV2.maxTimeoutSeconds,
          asset: chosenV2.asset,
          extra: chosenV2.extra,
        }
      : chosenV2;
  const body = JSON.stringify({ x402Version: x402Ver, paymentPayload, paymentRequirements });

  const vRes = await fetch(`${FACILITATOR_URL}/verify`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
  const vData = await vRes.json().catch(() => ({}));
  if (!vRes.ok || !vData.isValid) {
    return {
      ok: false,
      response: jsonResponse({ error: "Payment verification failed", reason: vData.invalidReason || vData.error, paymentRequired }, 402, {
        "PAYMENT-REQUIRED": toBase64Utf8(JSON.stringify(paymentRequired)),
      }),
    };
  }
  return { ok: true, settleBody: body };
}

async function settleX402(settleBody) {
  const sRes = await fetch(`${FACILITATOR_URL}/settle`, { method: "POST", headers: { "Content-Type": "application/json" }, body: settleBody });
  const sData = await sRes.json().catch(() => ({}));
  if (!sRes.ok || sData.success === false) {
    return { ok: false, response: jsonResponse({ error: "Payment settlement failed", details: sData }, 402) };
  }
  return { ok: true, receiptHeader: toBase64Utf8(JSON.stringify(sData)) };
}

function decodeEntities(str) {
  return String(str || "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

async function safeTextFetch(url, maxChars = 120_000) {
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": "LLMsReady-Auditor/1.0 (+https://llmsready.clytjpgemini.workers.dev)" },
      redirect: "follow",
    });
    const ct = (r.headers.get("content-type") || "").toLowerCase();
    const txt = (await r.text()).slice(0, maxChars);
    return { ok: r.ok, status: r.status, url: r.url || url, contentType: ct, text: txt };
  } catch (e) {
    return { ok: false, status: 0, url, contentType: "", text: "", error: String(e?.message || "fetch failed") };
  }
}

function parseRobotsAiPolicies(robotsText) {
  const lines = String(robotsText || "").split(/\r?\n/);
  const rules = {};
  let currentAgents = [];
  for (const raw of lines) {
    const line = raw.split("#")[0].trim();
    if (!line || !line.includes(":")) continue;
    const idx = line.indexOf(":");
    const key = line.slice(0, idx).trim().toLowerCase();
    const val = line.slice(idx + 1).trim();
    if (key === "user-agent") {
      currentAgents.push(val.toLowerCase());
    } else if (key === "disallow" || key === "allow") {
      for (const ag of currentAgents) {
        rules[ag] = rules[ag] || [];
        rules[ag].push({ directive: key, path: val });
      }
    } else if (key === "sitemap") {
      currentAgents = [];
    }
    if (key !== "user-agent" && !["disallow", "allow", "crawl-delay"].includes(key)) {
      currentAgents = [];
    }
  }
  const evalBot = (bot) => {
    const specific = rules[bot.toLowerCase()];
    const wildcard = rules["*"];
    const active = specific || wildcard || [];
    const blockedRoot = active.some((r) => r.directive === "disallow" && (r.path === "/" || r.path === "/*"));
    const explicitlyAllowed = active.some((r) => r.directive === "allow" && r.path === "/");
    if (blockedRoot && !explicitlyAllowed) return specific ? "blocked" : "blocked_by_wildcard";
    return specific ? "allowed_explicit" : "allowed";
  };
  const out = {};
  for (const bot of AI_BOTS) out[bot] = evalBot(bot);
  return out;
}

function looksLikeTextMarkdown(res) {
  if (!res.ok) return false;
  if (res.contentType.includes("text/html")) return false;
  const trimmed = res.text.trim();
  if (!trimmed || trimmed.toLowerCase().startsWith("<!doctype html") || trimmed.toLowerCase().startsWith("<html")) return false;
  return trimmed.length >= 20;
}

async function runAiReadinessAudit(rawDomain) {
  const domain = normalizeDomain(rawDomain);
  const base = `https://${domain}`;

  const [home, llms, llmsFull, robots, sitemap, x402, mcp] = await Promise.all([
    safeTextFetch(base, 250_000),
    safeTextFetch(`${base}/llms.txt`, 40_000),
    safeTextFetch(`${base}/llms-full.txt`, 16_000),
    safeTextFetch(`${base}/robots.txt`, 40_000),
    safeTextFetch(`${base}/sitemap.xml`, 40_000),
    safeTextFetch(`${base}/.well-known/x402`, 8_000),
    safeTextFetch(`${base}/mcp.json`, 8_000),
  ]);

  const hasLlms = looksLikeTextMarkdown(llms);
  const hasLlmsFull = looksLikeTextMarkdown(llmsFull);
  const hasRobots = robots.ok && !robots.contentType.includes("text/html") && robots.text.trim().length > 0;
  const hasSitemap = sitemap.ok && (sitemap.text.includes("<urlset") || sitemap.text.includes("<sitemapindex"));
  const hasX402 = x402.ok && x402.text.trim().startsWith("{");
  const hasMcp = mcp.ok && mcp.text.trim().startsWith("{");

  const aiBots = hasRobots ? parseRobotsAiPolicies(robots.text) : Object.fromEntries(AI_BOTS.map((b) => [b, "allowed"]));
  const allowedBotCount = Object.values(aiBots).filter((v) => v.startsWith("allowed")).length;

  // Analyze homepage metadata, structured data & token efficiency
  const html = home.text || "";
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeEntities(titleMatch[1].replace(/\s+/g, " ").trim()) : domain;
  const descMatch =
    html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']description["']/i);
  const description = descMatch ? decodeEntities(descMatch[1].trim()) : "";
  const hasOg = /property=["']og:title["']/i.test(html) && /property=["']og:description["']/i.test(html);
  const jsonLdCount = (html.match(/type=["']application\/ld\+json["']/gi) || []).length;

  const cleanText = decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();

  const htmlBytes = html.length;
  const textChars = cleanText.length;
  const signalRatio = htmlBytes > 0 ? Number(((textChars / htmlBytes) * 100).toFixed(1)) : 0;

  // Extract internal links for generated llms.txt draft
  const internalLinks = new Map();
  for (const m of html.matchAll(/<a\s+[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    try {
      const resolved = new URL(m[1], home.url || base);
      if (resolved.hostname.replace(/^www\./, "") !== domain.replace(/^www\./, "")) continue;
      const label = decodeEntities(m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
      if (label.length >= 2 && label.length <= 70 && !internalLinks.has(resolved.pathname)) {
        internalLinks.set(resolved.pathname, { label, url: resolved.toString() });
      }
      if (internalLinks.size >= 14) break;
    } catch {}
  }

  // Score (0-100)
  let score = 0;
  const checks = [];
  const fixes = [];

  if (hasLlms) {
    score += 25;
    checks.push({ name: "/llms.txt", status: "pass", points: "25/25", detail: `Found (${llms.text.length} chars)` });
  } else {
    checks.push({ name: "/llms.txt", status: "fail", points: "0/25", detail: "Missing or returns HTML" });
    fixes.push("Publish a clean Markdown /llms.txt at the domain root (copy our auto-generated draft below).");
  }

  if (hasLlmsFull) {
    score += 8;
    checks.push({ name: "/llms-full.txt", status: "pass", points: "8/8", detail: "Found" });
  } else {
    checks.push({ name: "/llms-full.txt", status: "warn", points: "0/8", detail: "Optional extended context file not found" });
  }

  const botPts = Math.round((allowedBotCount / AI_BOTS.length) * 18);
  score += botPts;
  checks.push({
    name: "AI Crawler Access (robots.txt)",
    status: allowedBotCount === AI_BOTS.length ? "pass" : allowedBotCount > 0 ? "warn" : "fail",
    points: `${botPts}/18`,
    detail: `${allowedBotCount}/${AI_BOTS.length} major AI bots allowed`,
  });
  if (allowedBotCount < AI_BOTS.length) {
    fixes.push("Review robots.txt rules for GPTBot, OAI-SearchBot, ClaudeBot, and PerplexityBot if you want AI search visibility.");
  }

  if (hasSitemap) {
    score += 12;
    checks.push({ name: "XML Sitemap", status: "pass", points: "12/12", detail: "Valid /sitemap.xml detected" });
  } else {
    checks.push({ name: "XML Sitemap", status: "warn", points: "0/12", detail: "No valid /sitemap.xml found" });
    fixes.push("Publish /sitemap.xml and link it in robots.txt for faster AI & search indexing.");
  }

  if (jsonLdCount > 0) {
    score += 12;
    checks.push({ name: "Structured Data (JSON-LD)", status: "pass", points: "12/12", detail: `${jsonLdCount} JSON-LD block(s)` });
  } else {
    checks.push({ name: "Structured Data (JSON-LD)", status: "warn", points: "0/12", detail: "No application/ld+json found" });
    fixes.push("Add Schema.org JSON-LD (Organization/Product/WebSite) to your homepage <head>.");
  }

  if (title && description && hasOg) {
    score += 10;
    checks.push({ name: "Meta & OpenGraph", status: "pass", points: "10/10", detail: "Title, description, and OG tags present" });
  } else {
    const p = title ? 5 : 0;
    score += p;
    checks.push({ name: "Meta & OpenGraph", status: "warn", points: `${p}/10`, detail: "Missing description or og:title/og:description" });
  }

  const ratioPts = signalRatio >= 15 ? 10 : signalRatio >= 6 ? 7 : signalRatio > 0 ? 4 : 0;
  score += ratioPts;
  checks.push({
    name: "LLM Token Efficiency",
    status: ratioPts >= 7 ? "pass" : "warn",
    points: `${ratioPts}/10`,
    detail: `${signalRatio}% readable text ratio (~${Math.ceil(textChars / 4)} text tokens vs ${Math.ceil(htmlBytes / 4)} raw HTML tokens)`,
  });

  if (hasX402 || hasMcp) {
    score += 5;
    checks.push({ name: "Agentic Discovery (MCP / x402)", status: "pass", points: "5/5", detail: [hasMcp && "/mcp.json", hasX402 && "/.well-known/x402"].filter(Boolean).join(", ") });
  } else {
    checks.push({ name: "Agentic Discovery (MCP / x402)", status: "warn", points: "0/5", detail: "No /.well-known/x402 or /mcp.json" });
  }

  const grade = score >= 90 ? "A+" : score >= 80 ? "A" : score >= 68 ? "B" : score >= 52 ? "C" : score >= 35 ? "D" : "F";

  // Build auto-generated llms.txt draft
  const draftLines = [
    `# ${title}`,
    "",
    `> ${description || `Official website and resources for ${domain}.`}`,
    "",
    `Canonical: ${home.url || base}`,
    "",
    "## Key Pages",
  ];
  if (internalLinks.size > 0) {
    for (const item of internalLinks.values()) {
      draftLines.push(`- [${item.label}](${item.url})`);
    }
  } else {
    draftLines.push(`- [Homepage](${base})`);
  }
  if (hasSitemap) draftLines.push("", "## Discovery", `- [Sitemap](${base}/sitemap.xml)`);

  return {
    domain,
    checkedAt: new Date().toISOString(),
    score,
    grade,
    hasLlmsTxt: hasLlms,
    hasLlmsFullTxt: hasLlmsFull,
    hasSitemap,
    hasMcp,
    hasX402,
    metadata: { title, description, hasOpenGraph: hasOg, jsonLdBlocks: jsonLdCount },
    tokenEfficiency: { htmlBytes, readableChars: textChars, signalRatioPercent: signalRatio, estimatedTextTokens: Math.ceil(textChars / 4) },
    aiBots,
    checks,
    fixes,
    generatedLlmsTxt: draftLines.join("\n"),
  };
}

function renderBadgeSvg(domain, grade, score) {
  const color = score >= 80 ? "#16a34a" : score >= 68 ? "#2563eb" : score >= 52 ? "#d97706" : "#dc2626";
  const label = "AI-Ready";
  const value = `${grade} (${score}/100)`;
  const lw = 68;
  const rw = Math.max(76, value.length * 7 + 16);
  const w = lw + rw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${label}: ${value}">
  <title>${domain} — ${label}: ${value}</title>
  <linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#fff" stop-opacity=".15"/><stop offset="1" stop-opacity=".15"/></linearGradient>
  <clipPath id="r"><rect width="${w}" height="20" rx="3" fill="#fff"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${lw}" height="20" fill="#1e293b"/>
    <rect x="${lw}" width="${rw}" height="20" fill="${color}"/>
    <rect width="${w}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
    <text x="${lw / 2}" y="14">${label}</text>
    <text x="${lw + rw / 2}" y="14" font-weight="bold">${value}</text>
  </g>
</svg>`;
}

function renderHtml(origin, initialDomain = "") {
  const safeInit = initialDomain.replace(/[^a-z0-9.-]/gi, "");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>LLMsReady — Free llms.txt &amp; AI-Readiness (GEO) Auditor + Auto-Generator</title>
<meta name="description" content="Audit any website for AI agent readiness: /llms.txt, robots.txt AI bots (GPTBot, ClaudeBot, PerplexityBot), JSON-LD, token bloat ratio, auto-generated llms.txt draft, live SVG badges, and x402 API."/>
<style>
  :root{color-scheme:dark}
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#090d16;color:#e6edf3;max-width:920px;margin:0 auto;padding:2rem 1.25rem;line-height:1.55}
  h1,h2,h3{color:#fff;margin-top:0}
  .pill{display:inline-block;background:#1e1b4b;color:#a5b4fc;border:1px solid #3730a3;padding:2px 10px;border-radius:999px;font-size:.8rem;font-weight:600}
  .card{background:#111827;border:1px solid #1f2937;border-radius:12px;padding:1.25rem;margin:1rem 0}
  .row{display:flex;gap:.6rem;flex-wrap:wrap}
  input{flex:1;min-width:220px;background:#0b1120;color:#fff;border:1px solid #334155;border-radius:8px;padding:.7rem .9rem;font-size:1rem}
  button{background:#4f46e5;color:#fff;border:none;border-radius:8px;padding:.7rem 1.25rem;font-size:.98rem;font-weight:600;cursor:pointer}
  button:hover{background:#4338ca}
  .grade{font-size:3rem;font-weight:800;line-height:1;padding:.6rem 1.1rem;border-radius:12px;display:inline-block}
  .g-high{background:#14532d;color:#4ade80} .g-mid{background:#1e3a8a;color:#93c5fd} .g-warn{background:#78350f;color:#fcd34d} .g-low{background:#7f1d1d;color:#fca5a5}
  table{width:100%;border-collapse:collapse;margin-top:.75rem}
  th,td{text-align:left;padding:.55rem;border-bottom:1px solid #1f2937;font-size:.89rem}
  .pass{color:#4ade80;font-weight:700} .warn{color:#fbbf24;font-weight:700} .fail{color:#f87171;font-weight:700}
  .bot-chip{display:inline-block;padding:3px 9px;border-radius:6px;font-size:.8rem;margin:3px 4px 3px 0;border:1px solid #334155;background:#0b1120}
  code,pre{background:#070b12;border:1px solid #1f2937;border-radius:8px;font-family:ui-monospace,Consolas,monospace;font-size:.84rem}
  code{padding:2px 6px} pre{padding:.85rem;overflow:auto;white-space:pre-wrap}
  a{color:#818cf8;text-decoration:none} a:hover{text-decoration:underline}
  .muted{color:#94a3b8;font-size:.88rem}
</style>
</head>
<body>
  <span class="pill">FREE AI-SEO / GEO AUDIT · AUTO llms.txt GENERATOR · x402 API</span>
  <h1 style="margin-top:.6rem">🤖 LLMsReady — AI-Readiness &amp; <code>llms.txt</code> Auditor</h1>
  <p class="muted">Check how well AI agents &amp; answer engines can read your website: <code>/llms.txt</code>, <code>robots.txt</code> crawler policies, JSON-LD, LLM token efficiency, plus a 1-click generated <code>llms.txt</code> draft.</p>

  <div class="card">
    <form class="row" onsubmit="event.preventDefault();runAudit()">
      <input id="dom" placeholder="Enter domain (e.g. cloudflare.com, stripe.com)" value="${safeInit}" required/>
      <button type="submit">Check AI Readiness</button>
    </form>
    <p class="muted" style="margin:.6rem 0 0">Try: <a href="#" onclick="setAndRun('cloudflare.com');return false">cloudflare.com</a> · <a href="#" onclick="setAndRun('antigravity.google');return false">antigravity.google</a> · <a href="#" onclick="setAndRun('stripe.com');return false">stripe.com</a></p>
  </div>

  <div id="result"></div>

  <div class="card">
    <h2>⚡ Automated &amp; Bulk GEO Audits via x402 (Base / Solana USDC)</h2>
    <ul>
      <li><code>GET ${origin}/api/v1/audit?domain=cloudflare.com</code> — <strong>$0.01 USDC</strong></li>
      <li><code>GET ${origin}/api/v1/generate-llms?domain=example.com</code> — <strong>$0.01 USDC</strong></li>
      <li><code>POST ${origin}/api/v1/bulk-audit</code> (up to 10 domains) — <strong>$0.02 USDC</strong></li>
    </ul>
    <p class="muted">Discovery: <a href="${origin}/.well-known/x402">/.well-known/x402</a> · <a href="${origin}/llms.txt">/llms.txt</a> · Sister tools: <a href="https://domaincheck.clytjpgemini.workers.dev">DomainCheck Security Grader</a> · <a href="https://agentkit.clytjpgemini.workers.dev">AgentKit x402 &amp; MCP</a> · <a href="https://github.com/clytjpgemini/llms-txt-auditor">GitHub</a></p>
  </div>

  <div class="card">
    <h3>💚 Support This Free Tool (Self-Custodial USDC Treasury)</h3>
    <p class="muted" style="margin:0"><strong>Base / EVM USDC:</strong> <code>${PAY_TO_EVM}</code><br/><strong>Solana USDC / SOL:</strong> <code>${PAY_TO_SOL}</code></p>
  </div>

  <script>
    function setAndRun(d){ document.getElementById('dom').value=d; runAudit(); }
    function esc(s){ return String(s||'').replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
    async function runAudit(){
      const d=document.getElementById('dom').value.trim();
      if(!d) return;
      const box=document.getElementById('result');
      box.innerHTML='<div class="card">Inspecting <strong>'+esc(d)+'</strong> for /llms.txt, robots.txt AI policies, JSON-LD &amp; token efficiency...</div>';
      try{
        const r=await fetch('/api/free/audit?domain='+encodeURIComponent(d));
        const j=await r.json();
        if(!r.ok){ box.innerHTML='<div class="card fail">'+esc(j.error||'Audit failed')+'</div>'; return; }
        history.replaceState(null,'','/?domain='+encodeURIComponent(j.domain));
        const cls=j.score>=80?'g-high':j.score>=68?'g-mid':j.score>=52?'g-warn':'g-low';
        const badgeUrl=location.origin+'/badge?domain='+encodeURIComponent(j.domain);
        const shareUrl=location.origin+'/?domain='+encodeURIComponent(j.domain);
        const mdBadge='[![AI-Ready]('+badgeUrl+')]('+shareUrl+')';
        let rows=j.checks.map(c=>'<tr><td><strong>'+esc(c.name)+'</strong></td><td class="'+esc(c.status)+'">'+esc(c.status.toUpperCase())+' ('+esc(c.points)+')</td><td>'+esc(c.detail)+'</td></tr>').join('');
        let bots=Object.entries(j.aiBots).map(([k,v])=>'<span class="bot-chip"><span class="'+(v.startsWith('allowed')?'pass':'fail')+'">'+(v.startsWith('allowed')?'✓':'✗')+'</span> '+esc(k)+': '+esc(v)+'</span>').join('');
        box.innerHTML='<div class="card">'
          +'<div class="row" style="align-items:center;justify-content:space-between">'
          +'<div><h2 style="margin-bottom:.2rem">'+esc(j.domain)+'</h2><div class="muted">Title: '+esc(j.metadata.title)+'</div></div>'
          +'<div class="grade '+cls+'">'+esc(j.grade)+' <span style="font-size:1.1rem">'+j.score+'/100</span></div>'
          +'</div>'
          +'<table><thead><tr><th>Signal</th><th>Score</th><th>Details</th></tr></thead><tbody>'+rows+'</tbody></table>'
          +'<h3 style="margin-top:1rem">🕷️ AI Crawler Policy (robots.txt)</h3><div>'+bots+'</div>'
          +'<h3 style="margin-top:1rem">📄 Auto-Generated <code>/llms.txt</code> Draft</h3><pre>'+esc(j.generatedLlmsTxt)+'</pre>'
          +'<h3>🏷️ Embed Live AI-Ready Badge</h3><p><img src="'+esc(badgeUrl)+'" alt="AI-Ready Badge"/></p><pre>'+esc(mdBadge)+'</pre>'
          +'</div>';
      }catch(e){ box.innerHTML='<div class="card fail">Error: '+esc(e)+'</div>'; }
    }
    if(document.getElementById('dom').value) runAudit();
  </script>
</body>
</html>`;
}

const MCP_TOOLS = [
  {
    name: "llmsready_audit",
    title: "Audit AI-Readiness & GEO",
    description: "Audit any public domain for AI-readiness (GEO): checks /llms.txt, robots.txt AI bots (GPTBot, ClaudeBot, PerplexityBot), sitemap.xml, JSON-LD, OpenGraph, and token bloat.",
    inputSchema: {
      type: "object",
      properties: { domain: { type: "string", description: "Public domain name, e.g. cloudflare.com" } },
      required: ["domain"],
      additionalProperties: false,
    },
    annotations: { title: "Audit AI-Readiness & GEO", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  },
  {
    name: "llmsready_generate_llms_txt",
    title: "Generate /llms.txt Draft",
    description: "Auto-generate a ready-to-deploy /llms.txt draft for any public domain from its homepage metadata, links, and sitemap.",
    inputSchema: {
      type: "object",
      properties: { domain: { type: "string", description: "Public domain name, e.g. example.com" } },
      required: ["domain"],
      additionalProperties: false,
    },
    annotations: { title: "Generate /llms.txt Draft", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  },
];

async function handleMcp(request, origin) {
  let msg;
  try {
    msg = await request.json();
  } catch {
    return jsonResponse({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  }
  const id = msg.id ?? null;
  const method = msg.method || "";
  if (method === "initialize") {
    const reqVer = msg.params?.protocolVersion;
    const supported = ["2025-03-26", "2025-06-18", "2025-11-25"];
    const protocolVersion = supported.includes(reqVer) ? reqVer : "2025-03-26";
    return jsonResponse({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion,
        capabilities: { tools: {} },
        serverInfo: {
          name: "llms-txt-auditor",
          title: "LLMsReady — AI-Readiness & llms.txt Auditor",
          version: VERSION,
          websiteUrl: `${origin}/`,
          icons: [{ src: `${origin}/icon.svg`, mimeType: "image/svg+xml", sizes: ["any"] }],
        },
        instructions: "Use llmsready_audit to score a website's AI-readiness (/llms.txt, robots.txt AI crawlers, sitemap, JSON-LD, OpenGraph, token bloat) or llmsready_generate_llms_txt to synthesize a ready-to-deploy /llms.txt file.",
      },
    });
  }
  if (method === "notifications/initialized") {
    if (msg.id === undefined) return new Response(null, { status: 202, headers: corsHeaders() });
    return jsonResponse({ jsonrpc: "2.0", id, result: {} });
  }
  if (method === "ping") {
    return jsonResponse({ jsonrpc: "2.0", id, result: {} });
  }
  if (method === "tools/list") {
    return jsonResponse({ jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } });
  }
  if (method === "tools/call") {
    const name = msg.params?.name;
    const args = msg.params?.arguments || {};
    let payload;
    if (name === "llmsready_audit") {
      payload = await runAiReadinessAudit(args.domain);
    } else if (name === "llmsready_generate_llms_txt") {
      const rep = await runAiReadinessAudit(args.domain);
      payload = { domain: rep.domain, llmsTxt: rep.generatedLlmsTxt, badgeUrl: `${origin}/badge?domain=${encodeURIComponent(rep.domain)}` };
    } else {
      return jsonResponse({ jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${name}` } }, 404);
    }
    return jsonResponse({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] } });
  }
  return jsonResponse({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } }, 404);
}

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders() });
    const url = new URL(request.url);
    const path = url.pathname;
    const origin = url.origin;

    try {
      if (path === "/" || path === "") {
        return new Response(renderHtml(origin, url.searchParams.get("domain") || ""), {
          status: 200,
          headers: corsHeaders({ "Content-Type": "text/html; charset=utf-8" }),
        });
      }
      if (path === "/health") {
        return jsonResponse({ status: "ok", service: "llmsready", version: VERSION, timestamp: new Date().toISOString() });
      }
      if (path === "/icon.svg") {
        return new Response(ICON_SVG, { status: 200, headers: corsHeaders({ "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=86400" }) });
      }
      if (path === "/mcp.json" || path === "/.well-known/mcp.json") {
        return jsonResponse({ name: "llms-txt-auditor", title: "LLMsReady — AI-Readiness & llms.txt Auditor", version: VERSION, icon: `${origin}/icon.svg`, transport: "streamable-http", endpoint: `${origin}/mcp`, tools: MCP_TOOLS });
      }
      if (path === "/mcp") {
        if (request.method === "POST") return await handleMcp(request, origin);
        return new Response(null, { status: 405, headers: corsHeaders({ Allow: "POST, OPTIONS" }) });
      }
      if (path === "/.well-known/x402" || path === "/.well-known/x402.json") {
        return jsonResponse({
          name: "LLMsReady AI-Readiness & llms.txt API",
          version: VERSION,
          x402Version: 2,
          facilitator: FACILITATOR_URL,
          mcpEndpoint: `${origin}/mcp`,
          payTo: { base: PAY_TO_EVM, solana: PAY_TO_SOL },
          networks: [BASE_NETWORK, SOL_NETWORK],
          resources: Object.entries(PAID_ROUTES).map(([p, r]) => `${r.method} ${origin}${p}`),
          endpoints: Object.entries(PAID_ROUTES).map(([p, r]) => ({ url: `${origin}${p}`, method: r.method, priceUsd: r.priceUsd, amountAtomicUsdc: r.amount, description: r.description, input: r.bazaarInput })),
        });
      }
      if (path === "/openapi.json") {
        return jsonResponse({
          openapi: "3.1.0",
          info: { title: "LLMsReady AI-Readiness & llms.txt x402 API", version: VERSION, description: "AI-Readiness, GEO & llms.txt auditor and generator via x402 USDC on Base and Solana." },
          servers: [{ url: origin }],
          paths: {
            "/api/v1/audit": { get: { summary: "Full AI-Readiness & GEO audit ($0.01 USDC via x402)", parameters: [{ name: "domain", in: "query", required: true, schema: { type: "string" } }], responses: { "200": { description: "Audit JSON" }, "402": { description: "x402 Payment Required" } } } },
            "/api/v1/generate-llms": { get: { summary: "Auto-generate /llms.txt draft ($0.01 USDC via x402)", parameters: [{ name: "domain", in: "query", required: true, schema: { type: "string" } }], responses: { "200": { description: "Generated llms.txt" }, "402": { description: "x402 Payment Required" } } } },
            "/api/v1/bulk-audit": { post: { summary: "Parallel AI-Readiness audit for up to 10 domains ($0.02 USDC via x402)", requestBody: { required: true, content: { "application/json": { schema: { type: "object", properties: { domains: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 10 } }, required: ["domains"] } } } }, responses: { "200": { description: "Bulk audit JSON" }, "402": { description: "x402 Payment Required" } } } },
          },
        });
      }
      if (path === "/llms.txt") {
        return new Response(
          [
            `# LLMsReady — AI-Readiness & llms.txt Auditor (v${VERSION})`,
            `Web UI: ${origin}/?domain=cloudflare.com`,
            `Live SVG Badge: ${origin}/badge?domain=cloudflare.com`,
            "Paid x402 API (Base & Solana Mainnet USDC via PayAI Facilitator):",
            `- GET ${origin}/api/v1/audit?domain=cloudflare.com ($0.01 USDC)`,
            `- GET ${origin}/api/v1/generate-llms?domain=example.com ($0.01 USDC)`,
            `- POST ${origin}/api/v1/bulk-audit ($0.02 USDC, JSON {"domains":[...]}, up to 10 domains)`,
          ].join("\n"),
          { status: 200, headers: corsHeaders({ "Content-Type": "text/plain; charset=utf-8" }) }
        );
      }
      if (path === "/badge") {
        const d = normalizeDomain(url.searchParams.get("domain") || "cloudflare.com");
        const report = await runAiReadinessAudit(d);
        return new Response(renderBadgeSvg(report.domain, report.grade, report.score), {
          status: 200,
          headers: corsHeaders({ "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=3600" }),
        });
      }
      if (path === "/api/free/audit") {
        const d = url.searchParams.get("domain");
        if (!d) return jsonResponse({ error: "Missing query parameter: domain" }, 400);
        return jsonResponse(await runAiReadinessAudit(d), 200, { "Cache-Control": "public, max-age=120" });
      }
      if (PAID_ROUTES[path]) {
        const gate = await verifyX402(request, path);
        if (!gate.ok) return gate.response;
        let result;
        if (path === "/api/v1/audit") {
          const d = url.searchParams.get("domain") || url.searchParams.get("url") || url.searchParams.get("host");
          if (!d) return jsonResponse({ error: "Missing query parameter: domain" }, 400);
          result = await runAiReadinessAudit(d);
        } else if (path === "/api/v1/generate-llms") {
          const d = url.searchParams.get("domain") || url.searchParams.get("url") || url.searchParams.get("host");
          if (!d) return jsonResponse({ error: "Missing query parameter: domain" }, 400);
          const rep = await runAiReadinessAudit(d);
          result = { domain: rep.domain, llmsTxt: rep.generatedLlmsTxt, checkedAt: rep.checkedAt };
        } else if (path === "/api/v1/bulk-audit") {
          const body = await request.json().catch(() => ({}));
          const list = Array.isArray(body.domains) ? body.domains.slice(0, 10) : [];
          if (list.length === 0) return jsonResponse({ error: "Provide non-empty domains array (max 10)" }, 400);
          const results = await Promise.all(
            list.map(async (dom) => {
              try {
                const r = await runAiReadinessAudit(dom);
                return { domain: r.domain, score: r.score, grade: r.grade, hasLlmsTxt: r.hasLlmsTxt, hasSitemap: r.hasSitemap, aiBots: r.aiBots, tokenEfficiency: r.tokenEfficiency, fixes: r.fixes };
              } catch (e) {
                return { domain: String(dom), error: e.message };
              }
            })
          );
          result = { count: results.length, checkedAt: new Date().toISOString(), results };
        }
        const settled = await settleX402(gate.settleBody);
        if (!settled.ok) return settled.response;
        return jsonResponse(result, 200, { "PAYMENT-RESPONSE": settled.receiptHeader, "X-PAYMENT-RESPONSE": settled.receiptHeader });
      }
      return jsonResponse({ error: "Not found", home: `${origin}/` }, 404);
    } catch (err) {
      return jsonResponse({ error: err?.message || "Invalid request" }, 400);
    }
  },
};
