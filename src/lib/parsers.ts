// Client-side parsers. Plain string handling, no network, no dependencies.
import { normHost } from "./catalog";

export type FormatId = "cloudflare" | "zscaler" | "squid" | "generic";

export const FORMATS: Record<FormatId, { label: string; hint: string }> = {
  cloudflare: { label: "Cloudflare Gateway", hint: "Logpush gateway_dns / gateway_http, NDJSON or CSV" },
  zscaler: { label: "Zscaler NSS web", hint: "CSV feed with a header row (datetime, login, url, cip…)" },
  squid: { label: "Squid access.log", hint: "Native log format, one request per line" },
  generic: { label: "Generic DNS / proxy", hint: "CSV or JSON with time, client IP and domain columns" },
};

export interface LogEvent {
  ts: number; // epoch ms, NaN if unknown
  host: string;
  src: string; // client IP
  user: string; // "" if the format has no user
  bytesOut: number; // bytes sent by the client, 0 if not logged
}

export interface ParseResult {
  format: FormatId;
  formatDetail: string;
  events: LogEvent[];
  lines: number;
  skipped: number;
  hasUser: boolean;
  hasBytes: boolean;
}

export class ParseError extends Error {}

// ---------- helpers ----------

export function splitCsvLine(line: string, sep = ","): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; } else q = false;
      } else cur += c;
    } else if (c === '"') q = true;
    else if (c === sep) { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function parseTime(v: unknown): number {
  if (v == null || v === "") return NaN;
  if (typeof v === "number") return v > 1e14 ? v / 1e6 : v > 1e11 ? v : v * 1000; // ns, ms, s
  const s = String(v).trim();
  if (/^\d+(\.\d+)?$/.test(s)) return parseTime(Number(s));
  // "2026-11-30 13:31:10" with no zone: read as UTC so every format lines up.
  if (/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(s)) return Date.parse(s.replace(" ", "T") + "Z");
  return Date.parse(s);
}

const n = (v: unknown) => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

/** Pick the first key present (case-insensitive) from a list of synonyms. */
function keyFinder(keys: string[]) {
  const lower = new Map(keys.map((k) => [k.toLowerCase().replace(/[\s_-]/g, ""), k]));
  return (...names: string[]) => {
    for (const nm of names) {
      const k = lower.get(nm.toLowerCase().replace(/[\s_-]/g, ""));
      if (k) return k;
    }
    return undefined;
  };
}

const SYN = {
  time: ["Datetime", "timestamp", "time", "ts", "date", "eventtime", "@timestamp", "query_time", "datetime"],
  host: ["QueryName", "HTTPHost", "query", "qname", "domain", "hostname", "host", "fqdn", "name", "dns_query", "url", "URL", "dest_host"],
  src: ["SrcIP", "SourceIP", "client_ip", "clientip", "src_ip", "srcip", "cip", "client", "source", "ip", "src"],
  user: ["Email", "login", "user", "username", "user_email", "email", "UserID"],
  bytes: ["reqsize", "bytes_out", "bytesout", "RequestSize", "sent_bytes", "cs_bytes"],
};

type Row = Record<string, unknown>;

function mapRows(rows: Row[], format: FormatId, detail: string, lines: number): ParseResult {
  if (!rows.length) throw new ParseError("The file has a header but no data rows.");
  const k = keyFinder(Object.keys(rows[0]));
  const kHost = k(...SYN.host);
  if (!kHost) throw new ParseError(`No domain column found. Expected one of: ${SYN.host.slice(0, 6).join(", ")}…`);
  const kTime = k(...SYN.time), kSrc = k(...SYN.src), kUser = k(...SYN.user), kBytes = k(...SYN.bytes);
  const events: LogEvent[] = [];
  let skipped = lines - rows.length;
  for (const r of rows) {
    const host = normHost(String(r[kHost] ?? ""));
    if (!host || !host.includes(".")) { skipped++; continue; }
    events.push({
      ts: kTime ? parseTime(r[kTime]) : NaN,
      host,
      src: kSrc ? String(r[kSrc] ?? "") : "",
      user: kUser ? String(r[kUser] ?? "").toLowerCase() : "",
      bytesOut: kBytes ? n(r[kBytes]) : 0,
    });
  }
  return {
    format, formatDetail: detail, events, lines, skipped,
    hasUser: !!kUser && events.some((e) => e.user),
    hasBytes: !!kBytes && events.some((e) => e.bytesOut > 0),
  };
}

function classifyKeys(keys: string[]): { format: FormatId; detail: string } {
  const k = keyFinder(keys);
  if (k("QueryName") && k("Datetime")) return { format: "cloudflare", detail: "Gateway DNS" };
  if (k("HTTPHost") && k("Datetime")) return { format: "cloudflare", detail: "Gateway HTTP" };
  if (k("login") && (k("cip") || k("urlcat") || k("urlcategory"))) return { format: "zscaler", detail: "NSS web feed" };
  return { format: "generic", detail: "column-mapped" };
}

// ---------- format parsers ----------

const SQUID = /^(\d{9,11}(?:\.\d+)?)\s+(\d+)\s+(\S+)\s+(\S+)\/(\d{3})\s+(\d+)\s+(\S+)\s+(\S+)\s+(\S+)/;

function parseSquid(lines: string[]): ParseResult {
  const events: LogEvent[] = [];
  let skipped = 0;
  for (const line of lines) {
    const m = SQUID.exec(line);
    if (!m) { skipped++; continue; }
    const host = normHost(m[8]);
    if (!host.includes(".")) { skipped++; continue; }
    events.push({ ts: Number(m[1]) * 1000, host, src: m[3], user: m[9] === "-" ? "" : m[9].toLowerCase(), bytesOut: 0 });
  }
  if (!events.length) throw new ParseError("Looked like a Squid log but no line matched the native format.");
  return { format: "squid", formatDetail: "native format", events, lines: lines.length, skipped, hasUser: events.some((e) => e.user), hasBytes: false };
}

function parseCsv(lines: string[]): ParseResult {
  const first = lines[0];
  const sep = (first.match(/\t/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? "\t" : ",";
  const header = splitCsvLine(first, sep).map((h) => h.replace(/^﻿/, ""));
  if (header.length < 2) throw new ParseError("Couldn't find a CSV header row.");
  const rows: Row[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i], sep);
    if (cells.length < 2) continue;
    const r: Row = {};
    for (let j = 0; j < header.length; j++) r[header[j]] = cells[j];
    rows.push(r);
  }
  const { format, detail } = classifyKeys(header);
  return mapRows(rows, format, `${detail}, CSV`, lines.length - 1);
}

function parseJson(text: string, lines: string[]): ParseResult {
  let rows: Row[] = [];
  let bad = 0;
  const t = text.trimStart();
  if (t.startsWith("[")) {
    try {
      const v = JSON.parse(t);
      if (!Array.isArray(v)) throw new Error();
      rows = v.filter((x) => x && typeof x === "object");
    } catch {
      throw new ParseError("The JSON array couldn't be parsed.");
    }
  } else {
    for (const l of lines) {
      try {
        const v = JSON.parse(l);
        if (v && typeof v === "object") rows.push(v); else bad++;
      } catch { bad++; }
    }
  }
  if (!rows.length) throw new ParseError("No JSON objects found.");
  const { format, detail } = classifyKeys(Object.keys(rows[0]));
  const res = mapRows(rows, format, `${detail}, ${t.startsWith("[") ? "JSON" : "NDJSON"}`, rows.length + bad);
  return res;
}

export function parseLog(text: string): ParseResult {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith("#"));
  if (!lines.length) throw new ParseError("The file is empty.");
  const first = lines[0].trimStart();
  if (first.startsWith("{") || first.startsWith("[")) return parseJson(text, lines);
  if (SQUID.test(first)) return parseSquid(lines);
  if (first.includes(",") || first.includes("\t")) return parseCsv(lines);
  throw new ParseError("Unrecognised format. Supported: Cloudflare Gateway, Zscaler NSS (CSV), Squid access.log, generic DNS CSV/JSON.");
}
