"use client";

import { useEffect } from "react";
import { captureSource, trackEvent } from "@/lib/analytics";

const VISIT_KEY = "omc-visit-logged";

/** Captures `?ref=` / referrer and logs one `visit` per browser session. */
export function FunnelVisit() {
  useEffect(() => {
    captureSource();
    try {
      if (window.sessionStorage.getItem(VISIT_KEY)) return;
      window.sessionStorage.setItem(VISIT_KEY, "1");
    } catch {
      return;
    }
    trackEvent("visit");
  }, []);

  return null;
}
