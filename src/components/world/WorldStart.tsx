"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { myName } from "@/components/game/names";
import { Panel } from "@/components/game/parts";
import { ButtonLink } from "@/components/ui/Button";
import { WorldLoading } from "./WorldLoading";

/** Opens a world room for this case under this device's detective name, then goes into the building. */
export function WorldStart({ caseId }: { caseId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ caseId, name: myName(), mode: "together", world: true }),
      }).catch(() => null);
      const body = await res?.json().catch(() => ({}));
      if (res?.ok) router.replace(`/r/${body.code}/world`);
      else setError(body?.error ?? "Couldn't open the building. Try again.");
    })();
  }, [caseId, router]);

  if (error) {
    return (
      <Panel className="mx-auto max-w-md text-center">
        <h1 className="font-display text-3xl text-cream">Can&apos;t open the building</h1>
        <p className="mt-3 font-bold text-cream/80">{error}</p>
        <div className="mt-6 flex justify-center">
          <ButtonLink href="/host">See all cases</ButtonLink>
        </div>
      </Panel>
    );
  }
  return <WorldLoading caseId={caseId} subtitle="Unlocking the building…" />;
}
