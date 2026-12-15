import type { IconName } from "./components/Icons";

export type SceneKind =
  // Bausteine von Clip 1 (Küchentisch mit Waage)
  | "feed"
  | "grundsicherung"
  | "asyl"
  | "sachleistung"
  | "anerkannt"
  | "gemeinsam"
  // allgemeine Bausteine für alle weiteren Clips
  | "hook"
  | "icon"
  | "balken"
  | "prozent"
  | "liste"
  | "menschen"
  | "abschluss";

export type Bar = { label: string; value: number; display?: string; color?: string };

export type Scene = {
  id: number;
  kind: SceneKind;
  text: string;
  overlay?: string;
  overlaySub?: string;
  badge?: string;
  countTo?: number;
  claim?: string;
  icons?: IconName[];
  bars?: Bar[];
  percent?: number;
  color?: string;
  items?: string[];
  /** Sekunden, aus timeline.json */
  visualStart: number;
  visualEnd: number;
};

export type Caption = { text: string; start: number; end: number };

export type ClipProps = {
  id: string;
  title: string;
  audioSrc: string | null;
  duration: number;
  scenes: Scene[];
  captions: Caption[];
  endcard: { name: string; logo: string | null; slogan?: string };
};
