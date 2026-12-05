import { useRef, useState, type DragEvent } from "react";
import { AlertCircle, FileText, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SAMPLES, type Sample } from "@/lib/samples";
import { FORMATS } from "@/lib/parsers";
import { cn } from "@/lib/utils";

export type IntakeState =
  | { kind: "idle" }
  | { kind: "loading"; name: string }
  | { kind: "error"; name: string; message: string };

interface Props {
  state: IntakeState;
  onFile: (f: File) => void;
  onSample: (s: Sample) => void;
}

export function Intake({ state, onFile, onSample }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const busy = state.kind === "loading";

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f && !busy) onFile(f);
  };

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_300px]">
      <div>
        <div
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={drop}
          className={cn(
            "flex min-h-[200px] flex-col items-center justify-center rounded-lg border border-dashed bg-white px-6 py-10 text-center transition-colors",
            over ? "border-accent bg-accent-soft" : "border-[#cfccc4]",
          )}
        >
          {state.kind === "loading" ? (
            <>
              <Loader2 className="size-5 animate-spin text-muted" />
              <p className="mt-3 font-medium">Reading {state.name}</p>
              <p className="text-[13px] text-muted">Parsing in this tab</p>
            </>
          ) : state.kind === "error" ? (
            <>
              <AlertCircle className="size-5 text-[#a3402c]" />
              <p className="mt-3 font-medium">Couldn't read {state.name}</p>
              <p className="mt-1 max-w-md text-[13px] text-muted">{state.message}</p>
              <Button variant="secondary" size="sm" className="mt-4" onClick={() => input.current?.click()}>
                Choose another file
              </Button>
            </>
          ) : (
            <>
              <Upload className="size-5 text-muted" />
              <p className="mt-3 font-medium">Drop a log export here</p>
              <p className="text-[13px] text-muted">
                or{" "}
                <button className="cursor-pointer text-accent underline-offset-2 hover:underline" onClick={() => input.current?.click()}>
                  choose a file
                </button>
                . CSV, JSON, NDJSON, .log or .gz
              </p>
            </>
          )}
          <input
            ref={input}
            type="file"
            className="hidden"
            accept=".csv,.json,.ndjson,.jsonl,.log,.txt,.gz,.tsv"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }}
          />
        </div>

        <p className="mt-5 text-[13px] text-muted">No export handy? Try a synthetic week of logs from a fictional 24-person company:</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
          {SAMPLES.map((s) => (
            <Button key={s.id} variant="secondary" size="sm" disabled={busy} onClick={() => onSample(s)}>
              <FileText />
              {s.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="text-[13px]">
        <p className="font-medium text-ink">Formats it reads</p>
        <ul className="mt-2 space-y-2.5">
          {Object.values(FORMATS).map((f) => (
            <li key={f.label}>
              <span className="text-ink">{f.label}</span>
              <span className="block text-muted">{f.hint}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-muted">
          Fields used: <span className="font-mono text-[12px] text-ink">time</span>, <span className="font-mono text-[12px] text-ink">client IP</span>, <span className="font-mono text-[12px] text-ink">user</span>, <span className="font-mono text-[12px] text-ink">hostname</span> and <span className="font-mono text-[12px] text-ink">bytes sent</span> when present. Everything else is ignored.
        </p>
      </div>
    </div>
  );
}
