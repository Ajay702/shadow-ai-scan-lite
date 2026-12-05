import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Intake, type IntakeState } from "@/components/Intake";
import { DIAGNOSTIC_URL, Report, type ScanMeta } from "@/components/Report";
import { analyze, type Report as R } from "@/lib/analyze";
import { parseLog, ParseError } from "@/lib/parsers";
import { netMark, netSince } from "@/lib/netwatch";
import type { Sample } from "@/lib/samples";

const MAX_BYTES = 300 * 1024 * 1024;
const tick = () => new Promise((r) => setTimeout(r, 0));

async function readFile(f: File): Promise<string> {
  if (f.size > MAX_BYTES) throw new ParseError("That file is over 300 MB. Export a shorter time range, or filter to external DNS queries first.");
  if (f.name.endsWith(".gz")) {
    // Browser-native gunzip, still entirely local.
    const stream = f.stream().pipeThrough(new DecompressionStream("gzip"));
    return new Response(stream).text();
  }
  return f.text();
}

export default function App() {
  const [intake, setIntake] = useState<IntakeState>({ kind: "idle" });
  const [result, setResult] = useState<{ report: R; meta: ScanMeta } | null>(null);

  async function scan(name: string, getText: () => Promise<string>, bytes?: number) {
    setIntake({ kind: "loading", name });
    await tick();
    try {
      const text = await getText();
      const mark = netMark();
      const t0 = performance.now();
      const report = analyze(parseLog(text));
      const ms = performance.now() - t0;
      const preview = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 6).map((l) => l.slice(0, 220));
      await tick();
      const meta: ScanMeta = { fileName: name, bytes: bytes ?? new Blob([text]).size, ms, requests: netSince(mark), preview };
      setResult({ report, meta });
      setIntake({ kind: "idle" });
      requestAnimationFrame(() => window.scrollTo({ top: 0 }));
    } catch (e) {
      const message = e instanceof ParseError ? e.message : `Unexpected error: ${(e as Error).message}`;
      setIntake({ kind: "error", name, message });
    }
  }

  const onFile = (f: File) => scan(f.name, () => readFile(f), f.size);
  const onSample = (s: Sample) => scan(s.file, s.load);

  return (
    <TooltipProvider>
      <div className="min-h-screen">
        <header className="no-print border-b border-line bg-white">
          <div className="mx-auto flex h-14 max-w-[1100px] items-center justify-between px-6">
            <button className="cursor-pointer text-[15px] font-semibold" onClick={() => setResult(null)}>
              Shadow AI scan lite
            </button>
            <p className="text-[13px] text-muted">
              Unofficial demo for{" "}
              <a href="https://www.isomorph.ai/" target="_blank" rel="noreferrer">Isomorph</a>, built from public information
            </p>
          </div>
        </header>

        <main className="mx-auto max-w-[1100px] px-6 pt-14 pb-24">
          <AnimatePresence mode="wait" initial={false}>
            {result ? (
              <motion.div key="report" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <Report report={result.report} meta={result.meta} onReset={() => setResult(null)} />
              </motion.div>
            ) : (
              <motion.div key="intake" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                <div className="max-w-[680px]">
                  <h1 className="text-[28px] leading-tight font-semibold tracking-tight">Find the AI tools your company already uses</h1>
                  <p className="mt-3 text-muted">
                    Drop a DNS or web proxy log export. It is read inside this browser tab and never uploaded. You get a
                    one-page inventory: AI services in use, who uses them, and hostnames that look like apps employees built
                    themselves.
                  </p>
                </div>
                <div className="mt-10">
                  <Intake state={intake} onFile={onFile} onSample={onSample} />
                </div>
                <BeforeAfter />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="no-print border-t border-line">
          <div className="mx-auto flex max-w-[1100px] flex-wrap justify-between gap-2 px-6 py-6 text-[13px] text-faint">
            <span>No analytics, no uploads. The production build sets connect-src 'none', so the browser blocks any request.</span>
            <span>Sample data is synthetic (fictional company Harborline).</span>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}

function BeforeAfter() {
  return (
    <section className="mt-20 grid gap-4 md:grid-cols-2">
      <div className="rounded-lg border border-line px-5 py-5">
        <p className="text-[13px] text-muted">Today</p>
        <p className="mt-1 font-medium">Book a scoping call first</p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-[13px] text-muted">
          <li>Pick a time on the <a href={DIAGNOSTIC_URL} target="_blank" rel="noreferrer">diagnostic page</a></li>
          <li>Agree which network logs to use and what the report covers</li>
          <li>Wait for the report. No sample output or log format is shown up front</li>
        </ol>
      </div>
      <div className="rounded-lg border border-line bg-white px-5 py-5">
        <p className="text-[13px] text-accent">With this page</p>
        <p className="mt-1 font-medium">See a first inventory before the call</p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-[13px] text-muted">
          <li>Export a day or a week from Cloudflare Gateway, Zscaler, Squid or any DNS log</li>
          <li>Drop it here. Parsing runs locally; the 9,938-line sample takes well under a second</li>
          <li>Bring the report to the call, or book the full diagnostic from it</li>
        </ol>
      </div>
    </section>
  );
}
