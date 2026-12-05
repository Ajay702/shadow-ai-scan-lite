// Counts every outgoing request the page attempts, so the report can show "0 network requests
// during the scan" as a measured number, not a promise. Two independent sources:
//  1. wrappers around fetch / XHR / sendBeacon / WebSocket / EventSource (catches attempts even if CSP blocks them)
//  2. the browser's own Resource Timing buffer (catches anything else the page loads: images, scripts, fonts)
let attempts = 0;
let installed = false;

export function installNetWatch() {
  if (installed) return;
  installed = true;
  performance.setResourceTimingBufferSize?.(5000);
  const f = window.fetch;
  window.fetch = (...a: Parameters<typeof fetch>) => { attempts++; return f(...a); };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...a: unknown[]) {
    attempts++;
    return (open as (...x: unknown[]) => void).apply(this, a);
  } as typeof open;
  if (navigator.sendBeacon) {
    const b = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (...a: Parameters<typeof b>) => { attempts++; return b(...a); };
  }
  for (const name of ["WebSocket", "EventSource"] as const) {
    const C = window[name] as unknown as new (...a: unknown[]) => object;
    if (!C) continue;
    const Wrapped = function (this: unknown, ...a: unknown[]) { attempts++; return new C(...a); };
    Wrapped.prototype = C.prototype;
    (window as unknown as Record<string, unknown>)[name] = Wrapped;
  }
}

export interface NetMark { attempts: number; resources: number }
export const netMark = (): NetMark => ({ attempts, resources: performance.getEntriesByType("resource").length });
export const netSince = (m: NetMark) => Math.max(attempts - m.attempts, performance.getEntriesByType("resource").length - m.resources);
