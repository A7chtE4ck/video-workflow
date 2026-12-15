import { Composition } from "remotion";
import { Clip } from "./Clip";
import type { ClipProps } from "./types";
import { FPS_VALUE } from "./timing";

const sample: ClipProps = {
  id: "vorschau",
  title: "Vorschau",
  audioSrc: null,
  duration: 8,
  endcard: { name: "Projektname", logo: null },
  captions: [{ text: "Vorschau ohne Ton", start: 0.2, end: 2 }],
  scenes: [
    { id: 1, kind: "feed", text: "", overlay: "Vorschau", visualStart: 0, visualEnd: 4 },
    { id: 2, kind: "grundsicherung", text: "", overlay: "563 € / Monat", countTo: 563, visualStart: 4, visualEnd: 8 },
  ],
};

export const Root: React.FC = () => (
  <Composition
    id="Clip"
    component={Clip}
    width={1080}
    height={1920}
    fps={FPS_VALUE}
    durationInFrames={Math.ceil(sample.duration * FPS_VALUE)}
    defaultProps={sample}
    calculateMetadata={({ props }) => ({
      durationInFrames: Math.ceil(props.duration * FPS_VALUE),
    })}
  />
);
