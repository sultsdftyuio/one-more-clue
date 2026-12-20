"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { WorldLoading } from "@/components/world/WorldLoading";
import { trackEvent } from "@/lib/analytics";
import { hasWorld } from "@/lib/world/plates";
import { myName } from "./names";
import { Panel } from "./parts";

/**
 * One tap to a room: opens a world room by default for cases with a painted building
 * (pass `?classic=1` to open the classic screens instead). Locked cases send you to buy them.
 */
export function QuickStart({ caseId }: { caseId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      const forceClassic = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("classic") === "1";
      const useWorld = hasWorld(caseId) && !forceClassic;
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ caseId, name: myName(), mode: "together", world: useWorld }),
      }).catch(() => null);
      const body = await res?.json().catch(() => ({}));
      if (res?.ok) {
        trackEvent("room_created", { case: caseId, mode: "together", world: useWorld });
        router.replace(useWorld ? `/r/${body.code}/world` : `/r/${body.code}`);
        return;
      }
      setError(body?.error ?? "Couldn't open the case. Try again.");
    })();
  }, [caseId, router]);

  if (error) {
    return (
      <Panel className="mx-auto max-w-md text-center">
        <h1 className="font-display text-3xl text-cream">Can&apos;t open this case</h1>
        <p className="mt-3 font-bold text-cream/80">{error}</p>
        <div className="mt-6 flex justify-center">
          <ButtonLink href="/host">See all cases</ButtonLink>
        </div>
      </Panel>
    );
  }
  return <WorldLoading caseId={caseId} subtitle="Opening the case file…" />;
}
