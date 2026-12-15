import { loadFont } from "@remotion/google-fonts/Nunito";

export const { fontFamily } = loadFont("normal", {
  weights: ["600", "800", "900"],
  subsets: ["latin", "latin-ext"],
});

export const C = {
  wall: "#FBEFE0",
  wallShade: "#F4E0C9",
  floor: "#E6CDB0",
  table: "#B9825B",
  tableDark: "#9A6A49",
  ink: "#2F3047",
  inkSoft: "#5C5E7A",
  terracotta: "#E07A5F",
  sand: "#F2CC8F",
  sage: "#81B29A",
  sageDark: "#5E8F78",
  navy: "#3D405B",
  coin: "#F2B544",
  coinEdge: "#C98A1E",
  white: "#FFFFFF",
  window: "#BFE0E8",
  windowWarm: "#FFD9A0",
  stamp: "#C8553D",
  check: "#4C9A6A",
};

/** Sicherer Bereich: oben/unten/rechts verdecken die Apps Bedienelemente. */
export const SAFE = { top: 250, bottom: 1560, left: 70, right: 940 };
export const OVERLAY_Y = 300;
export const CAPTION_Y = 1430;
