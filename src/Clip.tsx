import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { Captions } from "./components/Captions";
import { Endcard } from "./components/Endcard";
import { OverlayCard } from "./components/OverlayCard";
import { Feed } from "./scenes/Feed";
import { SceneVisual } from "./scenes/Generic";
import { Kitchen } from "./scenes/Kitchen";
import { C, fontFamily } from "./theme";
import { ease, findScene, FPS_VALUE, sec } from "./timing";
import type { ClipProps } from "./types";

const FADE = 8;

/** Allgemeine Clips: jede Szene hat ihr eigenes Bild, mit kurzer Überblendung. */
const GenericVisuals: React.FC<{ frame: number; props: ClipProps }> = ({ frame, props }) => {
  const hookClaim = props.scenes.find((s) => s.kind === "hook")?.claim;
  return (
    <>
      {props.scenes.map((s, i) => {
        const a = sec(s.visualStart);
        const b = sec(s.visualEnd);
        if (frame < a - FADE || frame > b + FADE) return null;
        const fadeIn = i === 0 ? 1 : ease(frame, a - FADE / 2, a + FADE / 2);
        return <SceneVisual key={s.id} scene={s} frame={frame - a} opacity={fadeIn} hookClaim={hookClaim} />;
      })}
    </>
  );
};

export const Clip: React.FC<ClipProps> = (props) => {
  const frame = useCurrentFrame();
  const { scenes } = props;
  const legacy = scenes.some((s) => s.kind === "grundsicherung");
  const kitchenStart = sec(findScene(scenes, "grundsicherung")?.visualStart ?? 1e6);
  const endStart = sec(findScene(scenes, "abschluss")?.visualStart ?? 1e6);
  const endcardStart = sec(props.duration - 2.3);

  const kitchenOpacity =
    ease(frame, kitchenStart - 6, kitchenStart + 8) * (1 - ease(frame, endStart - 8, endStart + 6));
  const feedMode = frame >= endStart - 8 ? "end" : "start";
  const feedLocal = feedMode === "end" ? frame - endStart : frame;

  return (
    <AbsoluteFill style={{ backgroundColor: C.wall, fontFamily }}>
      {props.audioSrc ? <Audio src={staticFile(props.audioSrc)} /> : null}
      {legacy ? (
        <>
          {kitchenOpacity > 0 ? <Kitchen frame={frame} scenes={scenes} opacity={kitchenOpacity} /> : null}
          {kitchenOpacity < 1 ? <Feed frame={feedLocal} mode={feedMode} opacity={1 - kitchenOpacity} /> : null}
        </>
      ) : (
        <GenericVisuals frame={frame} props={props} />
      )}
      {scenes.map((s) => (
        <OverlayCard key={s.id} frame={frame} scene={s} hideFrom={s.kind === "abschluss" ? endcardStart : undefined} />
      ))}
      <Captions t={frame / FPS_VALUE} captions={props.captions} />
      <Endcard frame={frame - endcardStart} name={props.endcard.name} logo={props.endcard.logo} slogan={props.endcard.slogan} />
    </AbsoluteFill>
  );
};
