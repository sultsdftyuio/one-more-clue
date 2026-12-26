import { track } from "@vercel/analytics";
import { normalizeSource, sourceFromReferrer, type FunnelEvent } from "@/lib/funnel/normalize";

/**
 * The funnels: visit -> try the warm-up / host a room -> start -> each chapter ->
 * finish -> share or rate it. Names are a fixed union so counters never fragment across typos.
 * Properties must never identify a person (no emails).
 */
export type ProductEvent = FunnelEvent;

export type EventProps = Record<string, string | number | boolean | null>;

const REF_STORAGE_KEY = "omc-ref";

/**
 * Captures the visitor's traffic source once per browser session:
 * `?ref=...` or `?utm_source=...` wins, then any saved session source, then `document.referrer`.
 */
export function captureSource(): string {
  if (typeof window === "undefined") return "direct";
  try {
    const params = new URLSearchParams(window.location.search);
    const tagged = params.get("ref") || params.get("utm_source");
    if (tagged) {
      const clean = normalizeSource(tagged);
      window.sessionStorage.setItem(REF_STORAGE_KEY, clean);
      return clean;
    }
    const saved = window.sessionStorage.getItem(REF_STORAGE_KEY);
    if (saved) return normalizeSource(saved);

    const fromRef = sourceFromReferrer(document.referrer, window.location.host);
    window.sessionStorage.setItem(REF_STORAGE_KEY, fromRef);
    return fromRef;
  } catch {
    return "direct";
  }
}

function sendFunnelCounter(event: ProductEvent, props?: EventProps) {
  if (typeof window === "undefined") return;
  const payload = JSON.stringify({
    event,
    source: captureSource(),
    caseId: typeof props?.case === "string" ? props.case : undefined,
  });
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/funnel", blob)) return;
    }
    void fetch("/api/funnel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    });
  } catch {
    // Analytics must never break the thing it is measuring.
  }
}

export function trackEvent(name: ProductEvent, props?: EventProps) {
  try {
    track(name, props);
  } catch {
    // Analytics must never break the thing it is measuring.
  }
  sendFunnelCounter(name, props);
}
