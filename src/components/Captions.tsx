import { interpolate } from "remotion";
import { C, CAPTION_Y } from "../theme";
import type { Caption } from "../types";

/** Eingebrannte Untertitel, 2 bis 3 Wörter, über dem unteren App-Bereich. */
export const Captions: React.FC<{ t: number; captions: Caption[] }> = ({ t, captions }) => {
  const cap = captions.find((c) => t >= c.start && t < c.end);
  if (!cap) return null;
  const p = interpolate(t - cap.start, [0, 0.12], [0.88, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        top: CAPTION_Y,
        left: 70,
        right: 140,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          background: C.ink,
          color: C.white,
          // lange Einzelwörter (z. B. Asylbewerberleistungsgesetz) kleiner setzen, damit sie passen
          fontSize: cap.text.length > 20 ? Math.max(40, Math.floor((64 * 20) / cap.text.length)) : 64,
          fontWeight: 900,
          lineHeight: 1.15,
          padding: "14px 34px 18px",
          borderRadius: 28,
          textAlign: "center",
          transform: `scale(${p})`,
          boxShadow: "0 10px 30px rgba(47,48,71,0.25)",
        }}
      >
        {cap.text}
      </div>
    </div>
  );
};
