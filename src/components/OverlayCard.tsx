import { interpolate } from "remotion";
import { C, OVERLAY_Y } from "../theme";
import { ease, pop, sec } from "../timing";
import type { Scene } from "../types";

/** Texteinblendung oben im sicheren Bereich, mit hochzählender Zahl. */
export const OverlayCard: React.FC<{ frame: number; scene: Scene; hideFrom?: number }> = ({
  frame,
  scene,
  hideFrom,
}) => {
  if (!scene.overlay) return null;
  const start = sec(scene.visualStart);
  const end = Math.min(sec(scene.visualEnd), hideFrom ?? 1e9);
  if (frame < start || frame > end + 1) return null;
  const local = frame - start;
  const inP = pop(local, 4);
  const out = 1 - ease(frame, end - 8, end);
  const opacity = Math.min(inP, out);

  let main = scene.overlay;
  const countTo = scene.countTo ?? (scene.kind === "prozent" ? scene.percent : undefined);
  if (countTo) {
    const n = Math.round(
      interpolate(local, [20, 20 + 45], [0, countTo], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    );
    const fmt = (x: number) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    main = main.includes(fmt(countTo)) ? main.replace(fmt(countTo), fmt(n)) : main.replace(String(countTo), String(n));
  }
  // Kurze Zahlen-Einblendungen („61 %“, „+647 € im Monat“) groß setzen
  const isNumber = Boolean(countTo) || /^[+−-]?\d[\d.,]*\s?[%€]?/.test(scene.overlay) && scene.overlay.length <= 18;
  const badgeP = scene.badge ? pop(local, 80, 11) : 0;

  return (
    <div
      style={{
        position: "absolute",
        top: OVERLAY_Y,
        left: 0,
        right: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity,
        transform: `translateY(${(1 - inP) * 40}px) scale(${0.92 + 0.08 * inP})`,
      }}
    >
      <div
        style={{
          background: C.white,
          borderRadius: 36,
          padding: "30px 48px",
          maxWidth: 860,
          boxShadow: "0 14px 40px rgba(47,48,71,0.16)",
          textAlign: "center",
          color: C.ink,
        }}
      >
        <div style={{ fontSize: isNumber ? 104 : 62, fontWeight: 900, lineHeight: 1.12, letterSpacing: -1, whiteSpace: "pre-line" }}>
          {main}
        </div>
        {scene.overlaySub ? (
          <div style={{ fontSize: 38, fontWeight: 700, color: C.inkSoft, marginTop: 12, lineHeight: 1.25, whiteSpace: "pre-line" }}>
            {scene.overlaySub}
          </div>
        ) : null}
      </div>
      {scene.badge ? (
        <div
          style={{
            marginTop: 22,
            background: C.terracotta,
            color: C.white,
            fontSize: 56,
            fontWeight: 900,
            borderRadius: 999,
            padding: "10px 36px",
            transform: `scale(${badgeP})`,
            opacity: Math.min(1, badgeP * 2),
          }}
        >
          {scene.badge}
        </div>
      ) : null}
    </div>
  );
};
