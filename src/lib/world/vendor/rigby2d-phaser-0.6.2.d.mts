import type * as Phaser from "phaser";

export interface RigbyAnimationEntry {
  name?: string;
  loop?: boolean;
  track?: number;
}

export interface RigbyAnimationState {
  tracks: (RigbyAnimationEntry | null)[];
  setAnimation(skeleton: RigbySkeletonData, track: number, name: string, loop?: boolean, mix?: number): RigbyAnimationEntry;
  addAnimation(skeleton: RigbySkeletonData, track: number, name: string, loop?: boolean, mix?: number, delay?: number | null): RigbyAnimationEntry;
  clearTrack(track: number): void;
  stop(): void;
  update(skeleton: RigbySkeletonData, dt: number): void;
  apply(skeleton: RigbySkeletonData, pose: unknown): void;
}

export interface RigbySkeletonData {
  bones: { name: string }[];
  slots: { name: string; attachment?: string | null; attachments?: { name: string }[] }[];
  animations: { name: string; duration?: number }[];
  skins: { name: string }[];
  skin?: string | null;
}

export interface RigbyLocalBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RigbySkeleton extends Omit<Phaser.GameObjects.Extern, "state"> {
  readonly key: string;
  readonly skeleton: RigbySkeletonData;
  readonly pose: unknown;
  readonly state: RigbyAnimationState;
  timeScale: number;
  skin: string | null;
  tintRGB: [number, number, number];
  flipX: boolean;
  flipY: boolean;
  localBounds?: RigbyLocalBounds;
  readonly animationNames: string[];
  readonly skinNames: string[];
  readonly stateMachineNames: string[];

  setTintRGB(r: number, g: number, b: number): this;
  play(name: string, loop?: boolean, mix?: number): RigbyAnimationEntry | null;
  queue(name: string, loop?: boolean, mix?: number, track?: number, delay?: number | null): RigbyAnimationEntry | null;
  setSkin(name: string | null): this;
  boneWorld(name: string): { x: number; y: number; rotation: number } | null;
  updateSize(): this;
}

export interface RigbyPhaserBundle {
  RigbyPlugin: typeof Phaser.Plugins.ScenePlugin;
  RigbySkeleton: new (
    scene: Phaser.Scene,
    x: number,
    y: number,
    key: string,
    animation?: string,
    loop?: boolean,
  ) => RigbySkeleton;
}

export function rigbyPhaser(phaser?: typeof Phaser): RigbyPhaserBundle;
