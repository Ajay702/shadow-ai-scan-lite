// Synthetic log generator. Writes the SAME fictional week of traffic in three export formats
// (Cloudflare Gateway DNS NDJSON, Zscaler NSS web CSV, Squid access.log) into samples/.
// Company, people and IPs are made up. Deterministic: same seed, same files.
import { writeFileSync, mkdirSync } from "node:fs";

let seed = 0x150a0f;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];

interface Person { email: string; ip: string; team: string }
const TEAMS: Record<string, { subnet: string; names: string[] }> = {
  engineering: { subnet: "10.20.4", names: ["arjun.mehta", "lena.fischer", "tomas.reyes", "nadia.karim", "sam.okafor", "yuki.tanaka", "ravi.iyer"] },
  sales: { subnet: "10.20.8", names: ["maria.lopez", "ben.carter", "aisha.bello", "chris.nolan2", "hannah.lee"] },
  finance: { subnet: "10.20.12", names: ["david.cohen", "priya.shah", "olga.petrova", "mark.osei"] },
  operations: { subnet: "10.20.16", names: ["jose.ortiz", "emma.walsh", "kofi.mensah", "li.wei", "sara.novak"] },
  people: { subnet: "10.20.20", names: ["grace.kim", "omar.haddad", "julia.berg"] },
};
const DOMAIN = "harborline.example";
const people: Person[] = [];
for (const [team, t] of Object.entries(TEAMS))
  t.names.forEach((n, i) => people.push({ email: `${n}@${DOMAIN}`, ip: `${t.subnet}.${21 + i * 7}`, team }));
const byTeam = (team: string) => people.filter((p) => p.team === team);
const who = (email: string) => people.find((p) => p.email.startsWith(email))!;

// Everyday traffic: most of any real log.
const BACKGROUND = [
  "outlook.office365.com", "login.microsoftonline.com", "teams.microsoft.com", "www.google.com", "mail.google.com",
  "slack.com", "app.slack.com", "edgeapi.slack.com", "zoom.us", "us02web.zoom.us", "github.com", "api.github.com",
  "harborline.my.salesforce.com", "www.linkedin.com", "harborline.atlassian.net", "www.notion.so", "drive.google.com",
  "docs.google.com", "update.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net", "www.youtube.com",
  "s3.amazonaws.com", "registry.npmjs.org", "pypi.org", "app.hubspot.com", "www.dropbox.com", "status.zoom.us",
  "ocsp.digicert.com", "time.apple.com", "www.bing.com", "en.wikipedia.org", "www.maersk.com", "www.flexport.com",
];
const NON_AI_HOSTED = ["harborline-careers.netlify.app", "status-harborline.pages.dev", "nextjs-portfolio-ytanaka.vercel.app"];

// [host, who uses it (team or email prefixes), events per working day across those people]
type Plan = [string, string[], number];
const AI: Plan[] = [
  ["chatgpt.com", ["sales", "finance", "operations", "people", "arjun", "lena", "ravi"], 140],
  ["ab.chatgpt.com", ["sales", "finance", "operations"], 30],
  ["claude.ai", ["engineering", "maria", "david"], 48],
  ["gemini.google.com", ["sales", "people"], 22],
  ["copilot.microsoft.com", ["finance", "operations"], 14],
  ["www.perplexity.ai", ["sales", "omar"], 16],
  ["chat.deepseek.com", ["tomas"], 4],
  ["api.openai.com", ["engineering"], 70],
  ["api.anthropic.com", ["arjun", "lena", "nadia"], 36],
  ["generativelanguage.googleapis.com", ["sam"], 6],
  ["api.githubcopilot.com", ["engineering"], 60],
  ["api2.cursor.sh", ["arjun", "tomas", "yuki", "ravi"], 40],
  ["lovable.dev", ["kofi", "grace", "maria"], 12],
  ["bolt.new", ["jose"], 4],
  ["replit.com", ["priya"], 5],
  ["otter.ai", ["sales"], 10],
  ["app.fireflies.ai", ["ben", "hannah"], 6],
  ["api.elevenlabs.io", ["aisha"], 2],
  ["gamma.app", ["sales", "people"], 6],
  ["harborline.app.n8n.cloud", ["emma", "li"], 9],
  ["hooks.zapier.com", ["operations"], 8],
  ["api.pinecone.io", ["nadia"], 7],
];
// Apps employees built and are now using with colleagues.
const APPS: Plan[] = [
  ["freight-quote-helper.lovable.app", ["kofi", "jose", "emma", "li", "sara", "maria"], 26],
  ["onboarding-buddy.lovable.app", ["grace", "omar", "julia"], 8],
  ["invoice-matcher.streamlit.app", ["priya", "david", "olga"], 14],
  ["claims-triage.replit.app", ["priya", "mark"], 6],
  ["harborline-rfp-bot.vercel.app", ["ben", "aisha", "hannah", "maria"], 9],
  ["ops-gpt.onrender.com", ["emma", "kofi"], 5],
  ["nadia-rag-demo.hf.space", ["nadia"], 3],
  ["tame-sunset-fizz.trycloudflare.com", ["tomas", "sara"], 4],
];

const resolve = (who_: string[]) =>
  who_.flatMap((w) => (TEAMS[w] ? byTeam(w) : [who(w)]));

interface Ev { ts: number; p: Person; host: string; up: number }
const events: Ev[] = [];
const START = Date.UTC(2026, 10, 30, 0, 0, 0); // Mon 30 Nov 2026
const DAYS = 5;
const workTime = (day: number) => {
  // 08:00-18:30 local (UTC-5), roughly bell-shaped around midday
  const h = 8 + (rand() + rand() + rand()) / 3 * 10.5;
  return START + day * 86400_000 + (h + 5) * 3600_000 + Math.floor(rand() * 60_000);
};
const emit = (plan: Plan[], upload: (h: string) => number) => {
  for (const [host, w, perDay] of plan) {
    const ps = resolve(w);
    for (let d = 0; d < DAYS; d++) {
      const n = Math.max(1, Math.round(perDay * (0.75 + rand() * 0.5)));
      for (let i = 0; i < n; i++) events.push({ ts: workTime(d), p: pick(ps), host, up: upload(host) });
    }
  }
};
emit(AI, (h) => (h.startsWith("api.") || h.includes("chatgpt") || h === "claude.ai" ? 2000 + Math.floor(rand() * 40000) : 800 + Math.floor(rand() * 4000)));
emit(APPS, () => 1200 + Math.floor(rand() * 18000));
emit(NON_AI_HOSTED.map((h): Plan => [h, ["sales", "people", "yuki"], 3]), () => 600 + Math.floor(rand() * 1500));
for (let d = 0; d < DAYS; d++)
  for (const p of people)
    for (let i = 0; i < 52 + Math.floor(rand() * 20); i++)
      events.push({ ts: workTime(d), p, host: pick(BACKGROUND), up: 400 + Math.floor(rand() * 3000) });
events.sort((a, b) => a.ts - b.ts);

const iso = (t: number) => new Date(t).toISOString().replace(/\.\d{3}Z$/, "Z");
mkdirSync("samples", { recursive: true });

// 1. Cloudflare Gateway DNS (Logpush gateway_dns dataset, NDJSON)
writeFileSync(
  "samples/cloudflare-gateway-dns.ndjson",
  events
    .map((e) =>
      JSON.stringify({
        Datetime: iso(e.ts), SrcIP: e.p.ip, SrcPort: 49152 + Math.floor(rand() * 16000), DstIP: "172.64.36.1", DstPort: 53,
        Protocol: "https", QueryName: e.host, QueryType: "A", ResolverDecision: "allowedOnNoPolicyMatch",
        Email: e.p.email, Location: "Harborline HQ", DeviceName: `HL-${e.p.email.split("@")[0].replace(".", "-").toUpperCase()}`,
      }),
    )
    .join("\n") + "\n",
);

// 2. Zscaler NSS web log, CSV feed with header
const zHead = ["datetime", "login", "proto", "url", "action", "urlcat", "reqsize", "respsize", "cip", "sip", "dept"];
const csv = (v: string | number) => (/[",]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
writeFileSync(
  "samples/zscaler-nss-web.csv",
  [zHead.join(",")]
    .concat(
      events.map((e) =>
        [
          new Date(e.ts).toISOString().replace("T", " ").slice(0, 19), e.p.email, "HTTPS", `${e.host}/`, "Allowed",
          "Miscellaneous or Unknown", e.up, 2000 + Math.floor(rand() * 90000), e.p.ip, "165.225.0.10", e.p.team,
        ].map(csv).join(","),
      ),
    )
    .join("\n") + "\n",
);

// 3. Squid access.log, native format (CONNECT for HTTPS)
writeFileSync(
  "samples/squid-access.log",
  events
    .map((e) => {
      const t = (e.ts / 1000).toFixed(3);
      const el = String(80 + Math.floor(rand() * 4000)).padStart(6);
      return `${t} ${el} ${e.p.ip} TCP_TUNNEL/200 ${e.up + 4000} CONNECT ${e.host}:443 ${e.p.email.split("@")[0]} HIER_DIRECT/${e.host} -`;
    })
    .join("\n") + "\n",
);

console.log(`${events.length} events, ${people.length} people, written to samples/`);
