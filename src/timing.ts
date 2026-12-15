import { Easing, interpolate, spring } from "remotion";
import type { Scene, SceneKind } from "./types";

export const FPS_VALUE = 30;

export const sec = (s: number) => Math.round(s * FPS_VALUE);

export const findScene = (scenes: Scene[], kind: SceneKind) => scenes.find((s) => s.kind === kind);

/** Frames seit Beginn der Szene (negativ = noch nicht begonnen). */
export const since = (frame: number, scene?: Scene) => (scene ? frame - sec(scene.visualStart) : -1e9);

export const ease = (frame: number, from: number, to: number, a = 0, b = 1) =>
  interpolate(frame, [from, to], [a, b], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

export const pop = (frame: number, delay = 0, damping = 14) =>
  spring({ frame: frame - delay, fps: FPS_VALUE, config: { damping, mass: 0.8 } });
