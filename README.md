# 🤖 LLMsReady — Free `llms.txt` & AI-Readiness (GEO) Auditor + Auto-Generator

Zero-dependency Cloudflare Worker that audits how AI agents and answer engines read any website — checking `/llms.txt`, `/llms-full.txt`, `robots.txt` policies for major AI crawlers (`GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`), `sitemap.xml`, `JSON-LD`, `OpenGraph`, MCP/x402 discovery, and HTML-to-text token efficiency — plus auto-generates a ready-to-paste `/llms.txt` draft and live SVG badges.

🌐 **Try it live**: https://llmsready.clytjpgemini.workers.dev  
🏷️ **Embed a live AI-Ready SVG badge**:

```markdown
[![AI-Ready](https://llmsready.clytjpgemini.workers.dev/badge?domain=cloudflare.com)](https://llmsready.clytjpgemini.workers.dev/?domain=cloudflare.com)
```

## Paid x402 API (Base & Solana Mainnet USDC, No API Key)

- `GET /api/v1/audit?domain=cloudflare.com` (`$0.01 USDC`)
- `GET /api/v1/generate-llms?domain=example.com` (`$0.01 USDC`)
- `POST /api/v1/bulk-audit` with `{"domains":["a.com","b.com"]}` (`$0.02 USDC`, up to 10 domains in parallel)

## Self-Hosting (1 Command)

```bash
npx wrangler deploy
```

Sister tools: [DomainCheck](https://github.com/clytjpgemini/domain-security-audit) · [AgentKit x402 & MCP](https://github.com/clytjpgemini/agentkit-x402)

License: MIT
