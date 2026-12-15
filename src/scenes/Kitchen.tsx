import { interpolate } from "remotion";
import { C } from "../theme";
import { ease, findScene, pop, since } from "../timing";
import type { Scene } from "../types";

const PIVOT = { x: 540, y: 905 };
const ARM = 165;
const HANG = 150;
const TABLE_Y = 1250;
const COINS_LEFT = 9;
const COINS_RIGHT = 7; // 455 / 563 * 9 ≈ 7

type Props = { frame: number; scenes: Scene[]; opacity: number };

const Coin: React.FC<{ x: number; y: number; o?: number }> = ({ x, y, o = 1 }) => (
  <g opacity={o}>
    <ellipse cx={x} cy={y + 6} rx={56} ry={15} fill={C.coinEdge} />
    <ellipse cx={x} cy={y} rx={56} ry={15} fill={C.coin} />
    <ellipse cx={x} cy={y} rx={34} ry={8} fill="none" stroke={C.coinEdge} strokeWidth={3} opacity={0.6} />
  </g>
);

export const Person: React.FC<{
  x: number;
  skin: string;
  hair: string;
  top: string;
  elder?: boolean;
  backpack?: boolean;
}> = ({ x, skin, hair, top, elder, backpack }) => (
  <g transform={`translate(${x} 0)`}>
    {backpack ? <rect x={70} y={1075} width={56} height={150} rx={22} fill={C.navy} /> : null}
    <path d="M -115 1260 L -105 1110 Q -100 1062 -50 1056 L 50 1056 Q 100 1062 105 1110 L 115 1260 Z" fill={top} />
    {backpack ? <path d="M 62 1066 L 40 1180" stroke={C.navy} strokeWidth={14} strokeLinecap="round" /> : null}
    <rect x={-20} y={1028} width={40} height={36} rx={10} fill={skin} />
    {elder ? <circle cx={0} cy={918} r={28} fill={hair} /> : null}
    <circle cx={0} cy={985} r={64} fill={skin} />
    {elder ? (
      <path d="M -66 980 Q -66 912 0 910 Q 66 912 66 980 Q 50 940 0 938 Q -50 940 -66 980 Z" fill={hair} />
    ) : (
      <path d="M -64 975 Q -64 915 0 914 Q 64 915 64 975 Q 46 948 0 946 Q -46 948 -64 975 Z" fill={hair} />
    )}
    <circle cx={-22} cy={990} r={6} fill={C.ink} />
    <circle cx={22} cy={990} r={6} fill={C.ink} />
    {elder ? (
      <g fill="none" stroke={C.ink} strokeWidth={4}>
        <circle cx={-22} cy={990} r={17} />
        <circle cx={22} cy={990} r={17} />
        <path d="M -5 990 L 5 990" />
      </g>
    ) : null}
    <path d="M -18 1016 Q 0 1030 18 1016" stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
    <circle cx={-38} cy={1012} r={10} fill="#E58C7A" opacity={0.35} />
    <circle cx={38} cy={1012} r={10} fill="#E58C7A" opacity={0.35} />
  </g>
);

const Pan: React.FC<{ x: number; y: number; coins: number[]; extra?: React.ReactNode }> = ({ x, y, coins, extra }) => (
  <g>
    <path d={`M ${x} ${y - HANG} L ${x - 88} ${y}`} stroke={C.inkSoft} strokeWidth={4} />
    <path d={`M ${x} ${y - HANG} L ${x + 88} ${y}`} stroke={C.inkSoft} strokeWidth={4} />
    {coins.map((p, i) =>
      p > 0 ? <Coin key={i} x={x} y={y - 12 - i * 12 - (1 - Math.min(1, p)) * 520} o={Math.min(1, p * 3)} /> : null,
    )}
    {extra}
    <path d={`M ${x - 100} ${y} Q ${x} ${y + 60} ${x + 100} ${y} Z`} fill={C.navy} />
  </g>
);

/** Szenen 2 bis 6: Küchentisch mit Waage. Alles hängt an der gemeinsamen Zeitachse. */
export const Kitchen: React.FC<Props> = ({ frame, scenes, opacity }) => {
  const s2 = findScene(scenes, "grundsicherung");
  const s3 = findScene(scenes, "asyl");
  const s4 = findScene(scenes, "sachleistung");
  const s5 = findScene(scenes, "anerkannt");
  const s6 = findScene(scenes, "gemeinsam");
  const f2 = since(frame, s2);
  const f3 = since(frame, s3);
  const f4 = since(frame, s4);
  const f5 = since(frame, s5);
  const f6 = since(frame, s6);

  // Münzen fallen nacheinander in die Schalen
  const left = Array.from({ length: COINS_LEFT }, (_, i) => pop(f2, 20 + i * 5, 13));
  const right = Array.from({ length: COINS_RIGHT + 2 }, (_, i) =>
    i < COINS_RIGHT ? pop(f3, 40 + i * 5, 13) : pop(f5, 24 + (i - COINS_RIGHT) * 6, 13),
  );
  // Szene 4: die oberen drei Münzen werden zu Tablett und Karte, in Szene 5 wieder zu Geld
  const toGoods = ease(f4, 18, 34) * (1 - ease(f5, 0, 14));
  const rightShown = right.map((p, i) => (i >= COINS_RIGHT - 3 && i < COINS_RIGHT ? p * (1 - toGoods) : p));

  const massL = left.reduce((a, b) => a + Math.min(1, b), 0);
  const massR = right.reduce((a, b) => a + Math.min(1, b), 0);
  const angle = -Math.max(-16, Math.min(16, 2.4 * (massL - massR)));
  const rad = (angle * Math.PI) / 180;
  const lx = PIVOT.x - ARM * Math.cos(rad);
  const ly = PIVOT.y - ARM * Math.sin(rad) + HANG;
  const rx = PIVOT.x + ARM * Math.cos(rad);
  const ry = PIVOT.y + ARM * Math.sin(rad) + HANG;

  const womanIn = pop(f2, 0, 16);
  const manIn = pop(f3, 6, 16);
  const scaleOut = ease(f6, 6, 30);
  const together = ease(f6, 10, 60);
  const warm = ease(f6, 0, 60);
  const cups = pop(f6, 30, 12);
  const stamp = pop(f5, 4, 9) * (1 - ease(f6, 0, 12));
  const goods = pop(f4, 26, 11) * (1 - ease(f5, 0, 14));

  // Kamera: langsam heran bis Szene 5, in Szene 6 zurück
  const push = interpolate(f2, [0, 1200], [1, 1.06], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cam = f6 > 0 ? interpolate(f6, [0, 120], [push, 0.96], { extrapolateRight: "clamp" }) : push;
  const camPush = f6 > 0 ? cam : push;

  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity }}>
      <rect x={-600} y={-600} width={2280} height={3120} fill={C.wall} />
      <g transform={`translate(540 1150) scale(${camPush}) translate(-540 -1150)`}>
        {/* Fenster */}
        <rect x={330} y={630} width={420} height={300} rx={18} fill={C.white} />
        <rect x={346} y={646} width={388} height={268} rx={10} fill={C.window} />
        <rect x={346} y={646} width={388} height={268} rx={10} fill={C.windowWarm} opacity={0.15 + 0.7 * warm} />
        <circle cx={650} cy={720} r={40} fill="#FFF3D6" opacity={0.4 + 0.6 * warm} />
        <rect x={532} y={646} width={16} height={268} fill={C.white} />
        <rect x={346} y={772} width={388} height={14} fill={C.white} />
        {/* Boden */}
        <rect x={-600} y={1330} width={2280} height={1300} fill={C.floor} />
        <rect x={-600} y={1322} width={2280} height={10} fill={C.wallShade} />
        {/* Personen hinter dem Tisch */}
        <g opacity={womanIn} transform={`translate(${together * 150} ${(1 - womanIn) * 60})`}>
          <Person x={165} skin="#E8B48F" hair="#C9CAD3" top={C.terracotta} elder />
        </g>
        <g opacity={Math.min(1, manIn * 1.4)} transform={`translate(${(1 - manIn) * 420 - together * 150} 0)`}>
          <Person x={915} skin="#B9845C" hair="#3A2E2A" top={C.sage} backpack />
        </g>
        {/* Tisch */}
        <rect x={60} y={TABLE_Y} width={960} height={34} rx={10} fill={C.table} />
        <rect x={80} y={TABLE_Y + 34} width={920} height={26} fill={C.tableDark} />
        <rect x={110} y={TABLE_Y + 60} width={30} height={250} fill={C.tableDark} />
        <rect x={940} y={TABLE_Y + 60} width={30} height={250} fill={C.tableDark} />
        {/* Hände auf dem Tisch */}
        <ellipse cx={265 + together * 150} cy={TABLE_Y + 4} rx={34} ry={16} fill="#E8B48F" opacity={womanIn} />
        <ellipse cx={815 - together * 150 + (1 - manIn) * 420} cy={TABLE_Y + 4} rx={34} ry={16} fill="#B9845C" opacity={manIn} />
        {/* Waage */}
        <g
          opacity={(1 - scaleOut) * pop(f2, 6, 15)}
          transform={`translate(540 1250) scale(${1 - 0.2 * scaleOut}) translate(-540 -1250)`}
        >
          <path d="M 460 1250 L 480 1214 L 600 1214 L 620 1250 Z" fill={C.navy} />
          <rect x={531} y={PIVOT.y} width={18} height={312} fill={C.navy} />
          <Pan
            x={lx}
            y={ly}
            coins={left}
          />
          <Pan
            x={rx}
            y={ry}
            coins={rightShown}
            extra={
              <g opacity={goods} transform={`translate(${PIVOT.x + 175} ${PIVOT.y - 150}) scale(${goods})`}>
                {/* Essenstablett */}
                <rect x={-150} y={-40} width={140} height={86} rx={14} fill={C.white} stroke={C.inkSoft} strokeWidth={5} />
                <circle cx={-108} cy={2} r={24} fill={C.sand} />
                <rect x={-72} y={-20} width={46} height={22} rx={6} fill={C.sage} />
                <rect x={-72} y={12} width={46} height={18} rx={6} fill={C.terracotta} />
                {/* Bezahlkarte mit Chip */}
                <rect x={10} y={-44} width={150} height={96} rx={14} fill={C.navy} />
                <rect x={30} y={-22} width={36} height={28} rx={6} fill={C.coin} />
                <rect x={30} y={24} width={100} height={10} rx={5} fill="#7C7FA0" />
              </g>
            }
          />
          <g transform={`rotate(${angle} ${PIVOT.x} ${PIVOT.y})`}>
            <rect x={PIVOT.x - ARM - 14} y={PIVOT.y - 9} width={2 * ARM + 28} height={18} rx={9} fill={C.navy} />
          </g>
          <circle cx={PIVOT.x} cy={PIVOT.y} r={18} fill={C.coin} stroke={C.navy} strokeWidth={6} />
        </g>
        {/* Stempel „anerkannt“ */}
        <g opacity={Math.min(1, stamp * 1.4)} transform={`translate(800 830) rotate(-12) scale(${2.2 - 1.2 * Math.min(1, stamp)})`}>
          <rect x={-190} y={-52} width={380} height={104} rx={14} fill="rgba(255,255,255,0.85)" stroke={C.stamp} strokeWidth={10} />
          <text x={0} y={22} textAnchor="middle" fontSize={62} fontWeight={900} fill={C.stamp} letterSpacing={4}>
            ANERKANNT
          </text>
        </g>
        {/* Zwei Tassen */}
        {[440, 640].map((x, i) => (
          <g key={x} opacity={cups} transform={`translate(${x} ${TABLE_Y}) scale(${cups})`}>
            <path d="M -40 -70 L 40 -70 L 34 0 L -34 0 Z" fill={i === 0 ? C.terracotta : C.sage} />
            <path d="M 38 -56 Q 66 -50 60 -28 Q 56 -14 36 -16" stroke={i === 0 ? C.terracotta : C.sage} strokeWidth={10} fill="none" />
            <path
              d={`M -10 -90 Q ${-24 + 8 * Math.sin(frame / 8 + i)} -115 -8 -140 Q ${6 + 8 * Math.sin(frame / 9 + i)} -160 -4 -185`}
              stroke="#FFFFFF"
              strokeWidth={8}
              fill="none"
              strokeLinecap="round"
              opacity={0.8}
            />
          </g>
        ))}
      </g>
    </svg>
  );
};
