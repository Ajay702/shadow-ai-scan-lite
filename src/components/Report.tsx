import { useState } from "react";
import { ArrowUpRight, Printer, RotateCcw, ShieldCheck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tip } from "@/components/ui/tooltip";
import type { GroupRow, Report as R } from "@/lib/analyze";
import { DOMAIN_COUNT, SERVICES } from "@/lib/catalog";
import { FORMATS } from "@/lib/parsers";
import { cn, fmt, fmtBytes } from "@/lib/utils";

export const DIAGNOSTIC_URL = "https://isomorph.ai/diagnostic.html";

export interface ScanMeta {
  fileName: string;
  bytes: number;
  ms: number;
  requests: number;
  preview: string[];
}

const day = (t: number) =>
  Number.isFinite(t) ? new Date(t).toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" }) : "unknown";
const dayYear = (t: number) =>
  Number.isFinite(t) ? new Date(t).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "unknown";
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export function Report({ report, meta, onReset }: { report: R; meta: ScanMeta; onReset: () => void }) {
  const r = report;
  const who = r.parse.hasUser ? "users" : "clients";
  const aiClients = new Set<string>();
  for (const g of r.parse.hasUser ? r.byUser : r.bySubnet) if (g.aiEvents) aiClients.add(g.key);

  return (
    <div className="space-y-12">
      {/* Header + meta */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[28px] leading-tight font-semibold tracking-tight">AI tool inventory</h2>
          <p className="mt-1 font-mono text-[13px] text-muted">
            {meta.fileName} · {FORMATS[r.parse.format].label} ({r.parse.formatDetail}) · {fmt(r.totalEvents)} events · {day(r.start)} to {dayYear(r.end)}
          </p>
        </div>
        <div className="no-print flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer />
            Print
          </Button>
          <Button variant="secondary" size="sm" onClick={onReset}>
            <RotateCcw />
            Scan another file
          </Button>
        </div>
      </div>

      {/* Before / after */}
      <section className="grid gap-4 md:grid-cols-2">
        <Card className="print-break overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Your export</CardTitle>
              <CardDescription>
                {fmtBytes(meta.bytes)}, {fmt(r.parse.lines)} lines. First lines as read:
              </CardDescription>
            </div>
          </CardHeader>
          <div className="border-t border-line bg-paper px-5 py-3 font-mono text-[12px] leading-[1.7] text-muted">
            {meta.preview.map((l, i) => (
              <div key={i} className="truncate">{l}</div>
            ))}
            <div className="text-faint">… {fmt(Math.max(0, r.parse.lines - meta.preview.length))} more</div>
          </div>
        </Card>
        <Card className="print-break">
          <CardHeader>
            <div>
              <CardTitle>What's in it</CardTitle>
              <CardDescription>Matched against {fmt(DOMAIN_COUNT)} public domains of {SERVICES.length} AI services and app hosts</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-3 gap-4">
              <Stat value={fmt(r.services.length)} label="AI services in use" />
              <Stat value={fmt(r.apps.length)} label="suspected employee-built apps" />
              <Stat value={`${pct(r.aiEvents, r.totalEvents)}%`} label={`of events went to AI (${fmt(r.aiEvents)})`} />
            </dl>
            <p className="mt-5 text-[13px] text-muted">
              {fmt(aiClients.size)} of {fmt(r.parse.hasUser ? r.byUser.length : r.bySubnet.length)} {r.parse.hasUser ? "users" : "subnets"} used at least one AI tool.
            </p>
            <p className="mt-3 flex items-center gap-2 border-t border-line pt-3 text-[13px]">
              <ShieldCheck className="size-4 text-accent" />
              <span>
                Parsed in {fmt(Math.max(1, Math.round(meta.ms)))} ms in this tab.{" "}
                <Tip content="Counted live: every fetch, XHR, beacon and WebSocket the page attempts, plus the browser's own resource timing list, from the moment the file was read until the report rendered.">
                  <span className="cursor-help font-medium underline decoration-dotted underline-offset-2">
                    {meta.requests} network {meta.requests === 1 ? "request" : "requests"}
                  </span>
                </Tip>{" "}
                during the scan.
              </span>
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Services */}
      <Section title="AI services seen" note={r.parse.hasBytes ? "Sorted by events. Sent is the request bytes your users uploaded to each service." : "Sorted by events."}>
        {r.services.length === 0 ? (
          <Empty>No known AI service domains in this file. If it is a DNS log, check it includes external queries, not only internal zones.</Empty>
        ) : (
          <ShowMore rows={r.services} initial={10} render={(rows) => (
            <Table>
              <thead>
                <tr>
                  <Th>Service</Th>
                  <Th>Type</Th>
                  <Th className="text-right">Events</Th>
                  <Th className="text-right">{who === "users" ? "Users" : "Clients"}</Th>
                  {r.parse.hasBytes && <Th className="text-right">Sent</Th>}
                  <Th className="text-right">First seen</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.service.id}>
                    <Td>
                      <span className="font-medium">{s.service.name}</span>
                      <span className="block font-mono text-[12px] text-faint">{s.hosts.slice(0, 3).join(", ")}{s.hosts.length > 3 ? ` +${s.hosts.length - 3}` : ""}</span>
                    </Td>
                    <Td className="text-muted">{s.categoryLabel}</Td>
                    <Td className="text-right tabular-nums">{fmt(s.events)}</Td>
                    <Td className="text-right tabular-nums">{fmt(s.clients)}</Td>
                    {r.parse.hasBytes && <Td className="text-right tabular-nums">{fmtBytes(s.bytesOut)}</Td>}
                    <Td className="text-right text-muted tabular-nums">{day(s.firstSeen)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )} />
        )}
      </Section>

      {/* Apps */}
      <Section
        title="Hostnames that look like employee-built apps"
        note="Subdomains on AI app builders, demo hosts and tunnels, plus hosted apps with AI-sounding names. Worth a short conversation with the people listed."
      >
        {r.apps.length === 0 ? (
          <Empty>No app-builder subdomains, tunnels or AI-named hosted apps in this file.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Hostname</Th>
                <Th>Why it's flagged</Th>
                <Th>{who === "users" ? "Used by" : "Clients"}</Th>
                <Th className="text-right">Events</Th>
                <Th className="text-right">First seen</Th>
              </tr>
            </thead>
            <tbody>
              {r.apps.map((a) => (
                <tr key={a.host}>
                  <Td>
                    <span className="font-mono text-[13px]">{a.host}</span>
                    <span className="block text-[12px] text-faint">{a.platform}</span>
                  </Td>
                  <Td className="text-muted">
                    {a.reason}
                    {a.confidence === "medium" && <span className="block text-[12px] text-faint">Name match only, check before acting</span>}
                  </Td>
                  <Td className="text-muted">
                    <People list={a.clients} />
                  </Td>
                  <Td className="text-right tabular-nums">{fmt(a.events)}</Td>
                  <Td className="text-right text-muted tabular-nums">{day(a.firstSeen)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {r.unflaggedHosted.length > 0 && (
          <p className="mt-3 text-[13px] text-muted">
            Not flagged: {r.unflaggedHosted.length} other hosted {r.unflaggedHosted.length === 1 ? "site" : "sites"} with no AI signal (
            <span className="font-mono text-[12px]">{r.unflaggedHosted.slice(0, 4).join(", ")}{r.unflaggedHosted.length > 4 ? ", …" : ""}</span>).
          </p>
        )}
      </Section>

      {/* Volume */}
      <Section title="Who is using AI" note="AI events per group, and what share of that group's traffic they are.">
        <Tabs defaultValue={r.parse.hasUser ? "user" : "subnet"}>
          <TabsList className="no-print mb-2">
            {r.parse.hasUser && <TabsTrigger value="user">By user</TabsTrigger>}
            <TabsTrigger value="subnet">By subnet</TabsTrigger>
          </TabsList>
          {r.parse.hasUser && (
            <TabsContent value="user">
              <GroupTable rows={r.byUser} keyLabel="User" mono={false} />
            </TabsContent>
          )}
          <TabsContent value="subnet">
            <GroupTable rows={r.bySubnet} keyLabel="Subnet" mono />
          </TabsContent>
        </Tabs>
      </Section>

      {/* CTA */}
      <section className="print-break rounded-lg border border-line bg-white px-6 py-6">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-[620px]">
            <h3 className="text-[15px] font-semibold">This is the lite version</h3>
            <p className="mt-1 text-muted">
              It only sees hostnames in one export. Isomorph's AI App Discovery Diagnostic is run with their team on
              your own network logs, which stay with you, and goes past a domain list.
            </p>
          </div>
          <a href={DIAGNOSTIC_URL} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "primary" }), "no-underline hover:no-underline")}>
            Get the full diagnostic
            <ArrowUpRight />
          </a>
        </div>
      </section>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <dd className="text-[28px] leading-none font-semibold tracking-tight tabular-nums">{value}</dd>
      <dt className="mt-2 text-[13px] leading-snug text-muted">{label}</dt>
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="print-break">
      <h3 className="text-[15px] font-semibold">{title}</h3>
      {note && <p className="mt-0.5 mb-4 text-[13px] text-muted">{note}</p>}
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-line bg-white px-5 py-6 text-[13px] text-muted">{children}</p>;
}

function People({ list }: { list: string[] }) {
  const short = list.map((u) => u.split("@")[0]);
  if (short.length <= 3) return <>{short.join(", ")}</>;
  return (
    <>
      {short.slice(0, 2).join(", ")}{" "}
      <Tip content={short.join(", ")}>
        <span className="cursor-help underline decoration-dotted underline-offset-2">+{short.length - 2} more</span>
      </Tip>
    </>
  );
}

function ShowMore<T>({ rows, initial, render }: { rows: T[]; initial: number; render: (rows: T[]) => React.ReactNode }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, initial);
  return (
    <>
      {render(shown)}
      {rows.length > initial && (
        <Button variant="ghost" size="sm" className="no-print mt-2 -ml-3" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${rows.length}`}
        </Button>
      )}
    </>
  );
}

function GroupTable({ rows, keyLabel, mono }: { rows: GroupRow[]; keyLabel: string; mono: boolean }) {
  const active = rows.filter((g) => g.aiEvents > 0);
  if (!active.length) return <Empty>No AI events to group.</Empty>;
  return (
    <ShowMore rows={active} initial={8} render={(shown) => (
      <Table>
        <thead>
          <tr>
            <Th>{keyLabel}</Th>
            <Th className="text-right">AI events</Th>
            <Th className="w-[220px]">Share of their traffic</Th>
            <Th>Top services</Th>
          </tr>
        </thead>
        <tbody>
          {shown.map((g) => {
            const p = pct(g.aiEvents, g.totalEvents);
            return (
              <tr key={g.key}>
                <Td className={mono ? "font-mono text-[13px]" : ""}>{g.key}</Td>
                <Td className="text-right tabular-nums">{fmt(g.aiEvents)}</Td>
                <Td>
                  <div className="flex items-center gap-3">
                    <div className="h-1.5 w-32 rounded-full bg-paper">
                      <div className="h-1.5 rounded-full bg-ink/70" style={{ width: `${p}%` }} />
                    </div>
                    <span className="text-muted tabular-nums">{p}%</span>
                  </div>
                </Td>
                <Td className="text-muted">
                  {g.services.slice(0, 3).map((s) => s.name).join(", ")}
                  {g.services.length > 3 && <span className="text-faint"> +{g.services.length - 3}</span>}
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    )} />
  );
}
