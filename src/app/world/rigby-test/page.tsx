import { notFound } from "next/navigation";
import { RigbyTestStage } from "@/components/world/RigbyTestStage";

export const metadata = {
  title: "Rigby2D + Phaser 4 Dev Test",
};

/**
 * Strictly dev-only sandbox to verify Rigby2D 0.6.2 WebGL skeletons, 10-band Phaser 4 Layers
 * (foreground occluders), RGB room-light tinting, and our `RigbyCharacterView` adapter.
 * Blocked in production builds so Rigby2D demo assets are never distributed.
 */
export default function RigbyTestPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <RigbyTestStage />;
}
