import { Img, staticFile } from "remotion";
import { C } from "../theme";
import { ease, pop } from "../timing";

/** Endkarte mit Logo (Platzhalter, solange kein Logo festgelegt ist). */
export const Endcard: React.FC<{ frame: number; name: string; logo: string | null; slogan?: string }> = ({
  frame,
  name,
  logo,
  slogan = "Prüf Zahlen, bevor du teilst.",
}) => {
  if (frame < 0) return null;
  const bg = ease(frame, 0, 10);
  const p = pop(frame, 6, 12);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `rgba(251,239,224,${bg})`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 36,
      }}
    >
      <div style={{ transform: `scale(${p})`, opacity: Math.min(1, p * 1.5) }}>
        {logo ? (
          <Img src={staticFile(logo)} style={{ width: 300, height: 300, objectFit: "contain" }} />
        ) : (
          <div
            style={{
              width: 300,
              height: 300,
              borderRadius: 999,
              border: `10px dashed ${C.inkSoft}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: C.inkSoft,
              fontSize: 64,
              fontWeight: 900,
            }}
          >
            LOGO
          </div>
        )}
      </div>
      <div style={{ opacity: ease(frame, 10, 20), fontSize: 64, fontWeight: 900, color: C.ink }}>{name}</div>
      <div
        style={{
          opacity: ease(frame, 16, 26),
          fontSize: 44,
          fontWeight: 800,
          color: C.white,
          background: C.check,
          padding: "14px 36px",
          borderRadius: 999,
        }}
      >
        {slogan}
      </div>
      <div style={{ opacity: ease(frame, 20, 30), fontSize: 38, fontWeight: 700, color: C.inkSoft }}>
        Quellen in der Beschreibung
      </div>
    </div>
  );
};
