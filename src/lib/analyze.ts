// Turns parsed log events into the one-page report. Pure functions, no I/O.
import { AI_NAME_HINT, CATEGORY_LABEL, matchHost, type Service } from "./catalog";
import type { LogEvent, ParseResult } from "./parsers";

export interface ServiceRow {
  service: Service;
  categoryLabel: string;
  hosts: string[];
  events: number;
  clients: number;
  bytesOut: number;
  firstSeen: number;
}

export interface AppRow {
  host: string;
  platform: string;
  confidence: "high" | "medium";
  reason: string;
  events: number;
  clients: string[];
  firstSeen: number;
}

export interface GroupRow {
  key: string;
  aiEvents: number;
  totalEvents: number;
  services: { name: string; events: number }[];
}

export interface Report {
  parse: ParseResult;
  totalEvents: number;
  aiEvents: number;
  start: number;
  end: number;
  clients: number;
  services: ServiceRow[];
  apps: AppRow[];
  unflaggedHosted: string[];
  bySubnet: GroupRow[];
  byUser: GroupRow[];
  matchedHosts: Set<string>;
}

const subnet24 = (ip: string) => {
  const m = /^(\d+\.\d+\.\d+)\.\d+$/.exec(ip);
  if (m) return `${m[1]}.0/24`;
  if (ip.includes(":")) return ip.split(":").slice(0, 4).join(":") + "::/64";
  return ip || "unknown";
};
const clientOf = (e: LogEvent) => e.user || e.src || "unknown";

const APP_REASON = {
  "ai-builder": "Subdomain on an AI app builder or AI demo host",
  tunnel: "A laptop exposed to the internet through a tunnel",
  generic: "Hosted app whose name suggests an AI tool",
} as const;

export function analyze(parse: ParseResult): Report {
  const svc = new Map<string, ServiceRow & { clientSet: Set<string>; hostSet: Set<string> }>();
  const apps = new Map<string, AppRow & { clientSet: Set<string> }>();
  const unflagged = new Set<string>();
  const matchedHosts = new Set<string>();
  const groups = { subnet: new Map<string, Map<string, number>>(), user: new Map<string, Map<string, number>>() };
  const totals = { subnet: new Map<string, number>(), user: new Map<string, number>() };
  const allClients = new Set<string>();
  let aiEvents = 0;
  let start = Infinity;
  let end = -Infinity;

  const bump = (kind: "subnet" | "user", key: string, name: string | null) => {
    totals[kind].set(key, (totals[kind].get(key) ?? 0) + 1);
    if (!name) return;
    let m = groups[kind].get(key);
    if (!m) groups[kind].set(key, (m = new Map()));
    m.set(name, (m.get(name) ?? 0) + 1);
  };

  for (const e of parse.events) {
    if (Number.isFinite(e.ts)) {
      if (e.ts < start) start = e.ts;
      if (e.ts > end) end = e.ts;
    }
    const client = clientOf(e);
    allClients.add(client);
    const m = matchHost(e.host);
    let label: string | null = null;

    if (m && m.service.appHost) {
      const sub = e.host.slice(0, -m.suffix.length - 1);
      const isApp = e.host !== m.suffix && sub !== "www";
      if (isApp) {
        const kind = m.service.appHost;
        const flagged = kind !== "generic" || AI_NAME_HINT.test(sub);
        if (flagged) {
          let a = apps.get(e.host);
          if (!a) {
            a = {
              host: e.host, platform: m.service.name, confidence: kind === "generic" ? "medium" : "high",
              reason: APP_REASON[kind], events: 0, clients: [], clientSet: new Set(), firstSeen: e.ts,
            };
            apps.set(e.host, a);
          }
          a.events++;
          a.clientSet.add(client);
          if (e.ts < a.firstSeen) a.firstSeen = e.ts;
          label = "Employee-built apps";
          matchedHosts.add(e.host);
        } else unflagged.add(e.host);
      }
    } else if (m) {
      let r = svc.get(m.service.id);
      if (!r) {
        r = {
          service: m.service, categoryLabel: CATEGORY_LABEL[m.service.category], hosts: [], hostSet: new Set(),
          events: 0, clients: 0, clientSet: new Set(), bytesOut: 0, firstSeen: e.ts,
        };
        svc.set(m.service.id, r);
      }
      r.events++;
      r.hostSet.add(e.host);
      r.clientSet.add(client);
      r.bytesOut += e.bytesOut;
      if (e.ts < r.firstSeen) r.firstSeen = e.ts;
      label = m.service.name;
      matchedHosts.add(e.host);
    }

    if (label) aiEvents++;
    bump("subnet", subnet24(e.src), label);
    if (parse.hasUser) bump("user", e.user || "(no user)", label);
  }

  const toGroups = (kind: "subnet" | "user"): GroupRow[] =>
    [...groups[kind].entries()]
      .map(([key, m]) => {
        const services = [...m.entries()].map(([name, events]) => ({ name, events })).sort((a, b) => b.events - a.events);
        return { key, aiEvents: services.reduce((n, s) => n + s.events, 0), totalEvents: totals[kind].get(key) ?? 0, services };
      })
      .sort((a, b) => b.aiEvents - a.aiEvents);

  return {
    parse,
    totalEvents: parse.events.length,
    aiEvents,
    start,
    end,
    clients: allClients.size,
    services: [...svc.values()]
      .map(({ clientSet, hostSet, ...r }) => ({ ...r, hosts: [...hostSet].sort(), clients: clientSet.size }))
      .sort((a, b) => b.events - a.events),
    apps: [...apps.values()]
      .map(({ clientSet, ...a }) => ({ ...a, clients: [...clientSet].sort() }))
      .sort((a, b) => (a.confidence === b.confidence ? b.clients.length - a.clients.length || b.events - a.events : a.confidence === "high" ? -1 : 1)),
    unflaggedHosted: [...unflagged].sort(),
    bySubnet: toGroups("subnet"),
    byUser: parse.hasUser ? toGroups("user") : [],
    matchedHosts,
  };
}
