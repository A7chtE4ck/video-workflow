import { Easing, interpolate } from "remotion";
import { C } from "../theme";
import { ease, pop } from "../timing";

const PHONE = { x: 230, y: 640, w: 620, h: 760 };

const Post: React.FC<{ y: number; i: number }> = ({ y, i }) => {
  const tones = [C.sand, C.sage, C.terracotta, C.window];
  return (
    <g transform={`translate(0 ${y})`}>
      <rect x={30} y={0} width={PHONE.w - 60} height={200} rx={24} fill={C.white} />
      <circle cx={80} cy={50} r={26} fill={tones[i % 4]} />
      <rect x={122} y={36} width={180} height={16} rx={8} fill="#D9D3CC" />
      <rect x={122} y={60} width={110} height={12} rx={6} fill="#E8E3DD" />
      <rect x={54} y={100} width={PHONE.w - 120} height={14} rx={7} fill="#E8E3DD" />
      <rect x={54} y={126} width={PHONE.w - 200} height={14} rx={7} fill="#E8E3DD" />
      <rect x={54} y={152} width={PHONE.w - 260} height={14} rx={7} fill="#E8E3DD" />
    </g>
  );
};

/** Szene 1 und 7: ein Feed, ein Kommentar mit der Behauptung, Lupe bzw. Häkchen. */
const DEFAULT_CLAIM = "„Geflüchtete kriegen mehr Geld als unsere Rentner.“";

/** Bricht den Kommentartext in Zeilen von höchstens ~22 Zeichen um. */
const wrap = (text: string, max = 22): string[] => {
  const lines: string[] = [];
  let cur = "";
  for (const w of text.split(" ")) {
    if (cur && (cur + " " + w).length > max) {
      lines.push(cur);
      cur = w;
    } else cur = cur ? cur + " " + w : w;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 4);
};

export const Feed: React.FC<{ frame: number; mode: "start" | "end"; opacity: number; claim?: string }> = ({
  frame,
  mode,
  opacity,
  claim = DEFAULT_CLAIM,
}) => {
  const lines = wrap(claim);
  const scroll =
    mode === "start"
      ? interpolate(frame, [0, 34], [0, 900], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        })
      : 900;
  const card = mode === "start" ? pop(frame, 28, 12) : 1;
  const lensIn = mode === "start" ? ease(frame, 62, 84) : 1;
  const morph = mode === "end" ? ease(frame, 14, 26) : 0;
  const checkP = mode === "end" ? pop(frame, 20, 10) : 0;
  const lensX = 600 + (1 - lensIn) * 420;
  const extra = Math.max(0, lines.length - 3) * 52; // lange Kommentare: Lupe und Häkchen tiefer
  const lensY = 1150 + extra + (1 - lensIn) * 300;

  return (
    <svg
      viewBox="0 0 1080 1920"
      style={{ position: "absolute", inset: 0, opacity }}
      width={1080}
      height={1920}
    >
      <rect width={1080} height={1920} fill={C.wall} />
      <circle cx={140} cy={1650} r={260} fill={C.wallShade} />
      <circle cx={980} cy={560} r={200} fill={C.wallShade} />
      {/* Telefon */}
      <rect x={PHONE.x - 22} y={PHONE.y - 22} width={PHONE.w + 44} height={PHONE.h + 44} rx={70} fill={C.navy} />
      <defs>
        <clipPath id="screen">
          <rect x={PHONE.x} y={PHONE.y} width={PHONE.w} height={PHONE.h} rx={50} />
        </clipPath>
      </defs>
      <g clipPath="url(#screen)">
        <rect x={PHONE.x} y={PHONE.y} width={PHONE.w} height={PHONE.h} fill="#F1ECE6" />
        <g transform={`translate(${PHONE.x} ${PHONE.y + 30 - scroll})`}>
          {Array.from({ length: 9 }).map((_, i) => (
            <Post key={i} i={i} y={i * 230} />
          ))}
        </g>
        <rect x={PHONE.x} y={PHONE.y} width={PHONE.w} height={PHONE.h} fill="#F1ECE6" opacity={0.55 * card} />
      </g>
      {/* Kommentar mit der Behauptung */}
      <g
        transform={`translate(540 960) scale(${0.6 + 0.4 * card}) translate(-540 -960)`}
        opacity={Math.min(1, card * 1.5)}
      >
        <rect x={250} y={810} width={580} height={130 + lines.length * 52} rx={30} fill={C.white} stroke={C.terracotta} strokeWidth={6} />
        <circle cx={310} cy={868} r={30} fill={C.sand} />
        <rect x={356} y={852} width={170} height={16} rx={8} fill="#D9D3CC" />
        <rect x={356} y={876} width={100} height={12} rx={6} fill="#E8E3DD" />
        {lines.map((l, i) => (
          <text key={i} x={290} y={960 + i * 50} fontSize={40} fontWeight={800} fill={C.ink}>
            {l}
          </text>
        ))}
      </g>
      {/* Lupe */}
      <g transform={`translate(${lensX} ${lensY}) rotate(-20)`} opacity={lensIn * (1 - morph)}>
        <rect x={-14} y={70} width={28} height={150} rx={14} fill={C.navy} />
        <circle cx={0} cy={0} r={92} fill="rgba(191,224,232,0.45)" stroke={C.navy} strokeWidth={22} />
      </g>
      {/* Häkchen */}
      <g transform={`translate(640 ${1130 + extra}) scale(${checkP})`}>
        <circle r={100} fill={C.check} />
        <path d="M -48 4 L -14 38 L 52 -34" stroke={C.white} strokeWidth={26} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
};
