import type { Metadata } from "next";
import { HarborStreetPreview } from "@/components/world/HarborStreetPreview";

export const metadata: Metadata = {
  title: "Cozy Harbor Old Town — One More Clue",
  robots: { index: false, follow: false },
};

export default function HarborWorldPage() {
  return <HarborStreetPreview />;
}
