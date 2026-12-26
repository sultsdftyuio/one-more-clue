import type { NextRequest } from "next/server";
import { isFunnelEvent } from "@/lib/funnel/normalize";
import { recordFunnelEvent } from "@/lib/funnel/store";
import { clientIp, NO_STORE } from "@/lib/rooms/http";
import { allowed } from "@/lib/rooms/limits";

/**
 * Lightweight fire-and-forget endpoint for funnel counters.
 * Always returns 204 (or 400 on bad event name) so analytics never disturb gameplay.
 */
export async function POST(request: NextRequest) {
  if (!(await allowed("funnel", clientIp(request)))) {
    return new Response(null, { status: 204, headers: NO_STORE });
  }

  let body: Record<string, unknown> = {};
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === "object") body = parsed as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 204, headers: NO_STORE });
  }

  if (!isFunnelEvent(body.event)) {
    return new Response(null, { status: 400, headers: NO_STORE });
  }

  try {
    await recordFunnelEvent({
      event: body.event,
      source: typeof body.source === "string" ? body.source : undefined,
      caseId: typeof body.caseId === "string" ? body.caseId : undefined,
    });
  } catch {
    // Counters must never fail a user request.
  }

  return new Response(null, { status: 204, headers: NO_STORE });
}
