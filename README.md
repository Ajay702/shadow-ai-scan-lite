# Shadow AI scan lite

A static page that turns your own DNS or proxy log export into an AI-tool inventory. It runs entirely in the browser and uploads nothing.

> Unofficial demo for [Isomorph](https://www.isomorph.ai/), built only from public information. It is not affiliated with Isomorph and uses no Isomorph code or branding.

## The problem

Isomorph's AI App Discovery Diagnostic starts with a call. [isomorph.ai/diagnostic.html](https://isomorph.ai/diagnostic.html)
says: *"Pick a time for a scoping call. We agree which network logs to use and what the report covers."* The page shows no
log format, sample report or timeline. A US security lead who wants to try it first has nothing to try.
Practitioners agree that discovery has to come from logs:
*"We can't expect employees to register their apps on their own."* ([zeltser.com](https://zeltser.com/security-governance-vibe-coding))

## What the demo shows

1. Drop a Cloudflare Gateway, Zscaler NSS, Squid or generic DNS export (CSV, JSON, NDJSON, .log or .gz), or click a bundled sample.
2. The format is detected and every line is parsed in the tab. Hostnames are matched against a curated list of public
   domains for AI chat assistants, model APIs, coding tools, AI app builders, and app hosts and tunnels (`src/lib/catalog.ts`).
3. You get a one-page report: AI services seen, hostnames that look like employee-built apps (and who uses them), AI volume
   by user or by /24 subnet, and a **Get the full diagnostic** button that links to Isomorph's existing booking page.
4. The report counts and shows the network requests made during the scan. In the production build, a
   `connect-src 'none'` CSP means the browser itself blocks any upload. Check it in the DevTools Network tab.

The bundled sample is a synthetic week (30 Nov to 4 Dec 2026) for a fictional 24-person company. It has 9,938 events and
produces 21 AI services, 8 suspected employee-built apps and 3,160 AI events (32%). The same traffic ships in all three
formats (`samples/`), and each format gives the same report. Regenerate it with `npm run samples`.

## Run it

```bash
npm install && npm run dev
```

Use `npm run build && npm run preview` to test the locked-down production build.

## How it could plug into Isomorph

- Host it as a static page next to `diagnostic.html`. It needs no backend, keys or data handling.
- The CTA can carry the summary counts as URL parameters into the booking form, so the scoping call starts from real numbers.
- The parsers and matcher (`src/lib/parsers.ts`, `catalog.ts`, `analyze.ts`) are dependency-free TypeScript and could also
  run inside Isomorph's own product against customer log sinks.

## Honest limits

- It sees hostnames only. It sees no payloads or prompts, and it cannot tell sanctioned from unsanctioned use.
- The domain list is hand-curated (83 domains, 67 services) and will miss tools. Generic hosts such as `*.vercel.app` are only
  flagged when their name suggests AI, so they need a human check.
- DNS logs count lookups, not requests. Resolver caching makes those counts lower than real usage.
- Parsing is done in one pass on the main thread. That works for files up to about 300 MB.
- Field mappings follow each vendor's public log docs and were tested against synthetic data, not real customer exports.

MIT licensed. See `LICENSE`.
