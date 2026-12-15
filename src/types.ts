export type SceneKind =
  | "feed"
  | "grundsicherung"
  | "asyl"
  | "sachleistung"
  | "anerkannt"
  | "gemeinsam"
  | "abschluss";

export type Scene = {
  id: number;
  kind: SceneKind;
  text: string;
  overlay?: string;
  overlaySub?: string;
  badge?: string;
  countTo?: number;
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
  endcard: { name: string; logo: string | null };
};
