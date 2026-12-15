import { interpolate } from "remotion";
import { Icon } from "../components/Icons";
import { C } from "../theme";
import { ease, FPS_VALUE, pop } from "../timing";
import type { Scene } from "../types";
import { Feed } from "./Feed";
import { Person } from "./Kitchen";

/** Mittlerer Bildbereich zwischen Texteinblendung (oben) und Untertiteln (unten). */
const MID = { top: 680, bottom: 1390, cx: 540 };

const Backdrop: React.FC<{ frame: number; tone?: string }> = ({ frame, tone = C.wallShade }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill={C.wall} />
    <circle cx={140 + Math.sin(frame / 90) * 12} cy={1650} r={260} fill={tone} />
    <circle cx={980} cy={560 + Math.cos(frame / 80) * 12} r={200} fill={tone} />
  </g>
);

const IconScene: React.FC<{ scene: Scene; frame: number; dur: number }> = ({ scene, frame, dur }) => {
  const icons = scene.icons ?? ["warnung"];
  const n = icons.length;
  const size = n === 1 ? 2.2 : n === 2 ? 1.5 : 1.15;
  const gap = n === 1 ? 0 : n === 2 ? 380 : 300;
  return (
    <g>
      {icons.map((name, i) => {
        const p = pop(frame, 6 + i * Math.min(24, Math.floor(dur / (n + 1))), 12);
        const x = MID.cx + (i - (n - 1) / 2) * gap;
        const y = 1030 + Math.sin((frame + i * 20) / 22) * 8;
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${size * p})`} opacity={Math.min(1, p * 1.5)}>
            <circle r={120} fill={C.wallShade} />
            <Icon name={name} />
          </g>
        );
      })}
    </g>
  );
};

const Bars: React.FC<{ scene: Scene; frame: number }> = ({ scene, frame }) => {
  const bars = scene.bars ?? [];
  const max = Math.max(...bars.map((b) => b.value), 1);
  const rowH = Math.min(200, (MID.bottom - MID.top - 40) / Math.max(1, bars.length));
  const colors = [C.terracotta, C.sage, C.navy, C.sand];
  return (
    <g>
      {bars.map((b, i) => {
        const grow = interpolate(frame, [12 + i * 18, 42 + i * 18], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const w = (b.value / max) * 760 * grow;
        const y = MID.top + 40 + i * rowH;
        const shown = Math.round(b.value * grow).toLocaleString("de-DE");
        return (
          <g key={i} opacity={ease(frame, 6 + i * 18, 16 + i * 18)}>
            <text x={130} y={y + 32} fontSize={40} fontWeight={800} fill={C.ink}>
              {b.label}
            </text>
            <rect x={130} y={y + 52} width={800} height={78} rx={39} fill={C.wallShade} />
            <rect x={130} y={y + 52} width={Math.max(78, w)} height={78} rx={39} fill={b.color ?? colors[i % 4]} />
            <text x={130 + Math.max(78, w) + (w > 600 ? -30 : 24)} y={y + 106} fontSize={44} fontWeight={900}
              textAnchor={w > 600 ? "end" : "start"} fill={w > 600 ? C.white : C.ink}>
              {b.display ? (grow > 0.98 ? b.display : shown) : shown}
            </text>
          </g>
        );
      })}
    </g>
  );
};

const DotGrid: React.FC<{ scene: Scene; frame: number }> = ({ scene, frame }) => {
  const pct = scene.percent ?? 0;
  const filled = Math.round(interpolate(frame, [15, 15 + 50], [0, pct], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const step = 66;
  const x0 = MID.cx - step * 4.5;
  const y0 = 735;
  return (
    <g>
      {Array.from({ length: 100 }).map((_, i) => {
        const r = Math.floor(i / 10);
        const c = i % 10;
        const on = i < filled;
        return (
          <circle key={i} cx={x0 + c * step} cy={y0 + r * step} r={24}
            fill={on ? (scene.color ?? C.terracotta) : C.wallShade} opacity={ease(frame, i * 0.25, i * 0.25 + 8)} />
        );
      })}
    </g>
  );
};

const List: React.FC<{ scene: Scene; frame: number; dur: number }> = ({ scene, frame, dur }) => {
  const items = scene.items ?? [];
  const n = items.length;
  const rowH = Math.min(170, (MID.bottom - MID.top) / Math.max(1, n));
  const spacing = Math.max(10, Math.floor((dur - 20) / Math.max(1, n)));
  return (
    <g>
      {items.map((it, i) => {
        const p = pop(frame, 8 + i * spacing, 13);
        const y = MID.top + i * rowH + 10;
        return (
          <g key={i} opacity={Math.min(1, p * 1.5)} transform={`translate(${(1 - p) * 80} 0)`}>
            <rect x={90} y={y} width={850} height={rowH - 24} rx={30} fill={C.white} />
            <circle cx={160} cy={y + (rowH - 24) / 2} r={42} fill={[C.terracotta, C.sage, C.navy, C.sand][i % 4]} />
            <text x={160} y={y + (rowH - 24) / 2 + 16} textAnchor="middle" fontSize={44} fontWeight={900} fill={C.white}>
              {i + 1}
            </text>
            <text x={230} y={y + (rowH - 24) / 2 + 15} fontSize={n > 4 ? 38 : 44} fontWeight={800} fill={C.ink}>
              {it}
            </text>
          </g>
        );
      })}
    </g>
  );
};

const Together: React.FC<{ frame: number }> = ({ frame }) => {
  const people = [
    { x: 250, skin: "#E8B48F", hair: "#C9CAD3", top: C.terracotta, elder: true },
    { x: 540, skin: "#8D5A3B", hair: "#2B211E", top: C.navy },
    { x: 830, skin: "#B9845C", hair: "#3A2E2A", top: C.sage, backpack: true },
  ];
  return (
    <g>
      {people.map((p, i) => {
        const s = pop(frame, 4 + i * 8, 14);
        return (
          <g key={i} opacity={s} transform={`translate(0 ${(1 - s) * 80})`}>
            <Person {...p} />
          </g>
        );
      })}
      {[0, 1, 2].map((i) => {
        const t = (frame - 20 - i * 25) / 60;
        if (t < 0) return null;
        const k = t % 1;
        return (
          <g key={`h${i}`} opacity={1 - k} transform={`translate(${380 + i * 160} ${880 - k * 180}) scale(0.35)`}>
            <Icon name="herz" />
          </g>
        );
      })}
      <rect x={60} y={1250} width={960} height={34} rx={10} fill={C.table} />
    </g>
  );
};

/** Bild einer Szene; frame zählt ab Szenenbeginn. */
export const SceneVisual: React.FC<{ scene: Scene; frame: number; opacity: number; hookClaim?: string }> = ({
  scene,
  frame,
  opacity,
  hookClaim,
}) => {
  const dur = Math.round((scene.visualEnd - scene.visualStart) * FPS_VALUE);
  if (scene.kind === "hook" || scene.kind === "abschluss") {
    return (
      <Feed frame={frame} mode={scene.kind === "hook" ? "start" : "end"} opacity={opacity}
        claim={scene.claim ?? hookClaim} />
    );
  }
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity }}>
      <Backdrop frame={frame} />
      {scene.kind === "icon" ? <IconScene scene={scene} frame={frame} dur={dur} /> : null}
      {scene.kind === "balken" ? <Bars scene={scene} frame={frame} /> : null}
      {scene.kind === "prozent" ? <DotGrid scene={scene} frame={frame} /> : null}
      {scene.kind === "liste" ? <List scene={scene} frame={frame} dur={dur} /> : null}
      {scene.kind === "menschen" ? <Together frame={frame} /> : null}
    </svg>
  );
};
