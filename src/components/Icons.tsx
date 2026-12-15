import { C } from "../theme";

/** Flache Symbole im Feld −100…100. Farben aus dem gemeinsamen Thema. */
export type IconName =
  | "telefon"
  | "schild"
  | "megafon"
  | "herz"
  | "auge"
  | "lupe"
  | "sprechblase"
  | "warnung"
  | "menschen"
  | "euro"
  | "pflege"
  | "roboter"
  | "maske"
  | "zitat"
  | "pfeil"
  | "uhr"
  | "kamera"
  | "flamme";

const S = { stroke: C.navy, strokeWidth: 12, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const Icon: React.FC<{ name: IconName }> = ({ name }) => {
  switch (name) {
    case "telefon":
      return (
        <g>
          <rect x={-55} y={-95} width={110} height={190} rx={22} fill={C.navy} />
          <rect x={-42} y={-75} width={84} height={140} rx={8} fill={C.window} />
          <circle cx={0} cy={80} r={7} fill={C.white} />
        </g>
      );
    case "schild":
      return (
        <g>
          <path d="M 0 -95 L 80 -65 L 80 5 Q 80 65 0 98 Q -80 65 -80 5 L -80 -65 Z" fill={C.sage} />
          <path d="M -32 0 L -8 26 L 38 -28" fill="none" {...S} stroke={C.white} strokeWidth={16} />
        </g>
      );
    case "megafon":
      return (
        <g>
          <path d="M -70 -25 L 30 -75 L 30 75 L -70 25 Z" fill={C.terracotta} />
          <rect x={-90} y={-30} width={30} height={60} rx={8} fill={C.navy} />
          <path d="M -60 28 L -40 85" {...S} />
          <path d="M 55 -40 Q 80 0 55 40" fill="none" {...S} />
          <path d="M 75 -65 Q 115 0 75 65" fill="none" {...S} />
        </g>
      );
    case "herz":
      return (
        <path
          d="M 0 85 C -95 25 -95 -55 -45 -75 C -20 -85 0 -65 0 -45 C 0 -65 20 -85 45 -75 C 95 -55 95 25 0 85 Z"
          fill={C.terracotta}
        />
      );
    case "auge":
      return (
        <g>
          <path d="M -95 0 Q 0 -85 95 0 Q 0 85 -95 0 Z" fill={C.white} stroke={C.navy} strokeWidth={12} />
          <circle r={34} fill={C.sage} />
          <circle r={15} fill={C.navy} />
        </g>
      );
    case "lupe":
      return (
        <g transform="rotate(-20)">
          <rect x={-12} y={45} width={24} height={70} rx={12} fill={C.navy} />
          <circle cy={-10} r={58} fill="rgba(191,224,232,0.6)" stroke={C.navy} strokeWidth={18} />
        </g>
      );
    case "sprechblase":
      return (
        <g>
          <path d="M -90 -65 Q -90 -85 -70 -85 L 70 -85 Q 90 -85 90 -65 L 90 25 Q 90 45 70 45 L -10 45 L -50 85 L -45 45 L -70 45 Q -90 45 -90 25 Z" fill={C.white} stroke={C.navy} strokeWidth={10} />
          <circle cx={-40} cy={-20} r={11} fill={C.navy} />
          <circle cx={0} cy={-20} r={11} fill={C.navy} />
          <circle cx={40} cy={-20} r={11} fill={C.navy} />
        </g>
      );
    case "warnung":
      return (
        <g>
          <path d="M 0 -90 L 92 75 L -92 75 Z" fill={C.sand} stroke={C.navy} strokeWidth={10} strokeLinejoin="round" />
          <rect x={-9} y={-35} width={18} height={65} rx={9} fill={C.navy} />
          <circle cy={52} r={11} fill={C.navy} />
        </g>
      );
    case "menschen":
      return (
        <g>
          <circle cx={-48} cy={-38} r={28} fill="#E8B48F" />
          <path d="M -95 60 Q -95 -2 -48 -2 Q -1 -2 -1 60 Z" fill={C.terracotta} />
          <circle cx={48} cy={-38} r={28} fill="#B9845C" />
          <path d="M 1 60 Q 1 -2 48 -2 Q 95 -2 95 60 Z" fill={C.sage} />
          <circle cx={0} cy={-10} r={30} fill="#D9A27A" />
          <path d="M -52 90 Q -52 22 0 22 Q 52 22 52 90 Z" fill={C.navy} />
        </g>
      );
    case "euro":
      return (
        <g>
          <circle r={88} fill={C.coin} stroke={C.coinEdge} strokeWidth={10} />
          <text y={36} textAnchor="middle" fontSize={110} fontWeight={900} fill={C.coinEdge}>
            €
          </text>
        </g>
      );
    case "pflege":
      return (
        <g>
          <rect x={-85} y={-85} width={170} height={170} rx={34} fill={C.white} stroke={C.navy} strokeWidth={10} />
          <path d="M -20 -55 L 20 -55 L 20 -20 L 55 -20 L 55 20 L 20 20 L 20 55 L -20 55 L -20 20 L -55 20 L -55 -20 L -20 -20 Z" fill={C.terracotta} />
        </g>
      );
    case "roboter":
      return (
        <g>
          <rect x={-75} y={-55} width={150} height={120} rx={26} fill={C.window} stroke={C.navy} strokeWidth={10} />
          <circle cx={-30} cy={0} r={16} fill={C.navy} />
          <circle cx={30} cy={0} r={16} fill={C.navy} />
          <path d="M -25 38 L 25 38" {...S} />
          <path d="M 0 -55 L 0 -85" {...S} />
          <circle cy={-90} r={12} fill={C.terracotta} />
        </g>
      );
    case "maske":
      return (
        <g>
          <path d="M -90 -50 Q 0 -80 90 -50 Q 90 50 0 80 Q -90 50 -90 -50 Z" fill={C.white} stroke={C.navy} strokeWidth={10} />
          <path d="M -60 -10 Q -40 -30 -20 -10" fill="none" {...S} />
          <path d="M 20 -10 Q 40 -30 60 -10" fill="none" {...S} />
          <path d="M -30 35 Q 0 55 30 35" fill="none" {...S} />
        </g>
      );
    case "zitat":
      return (
        <g>
          <rect x={-90} y={-80} width={180} height={160} rx={26} fill={C.white} stroke={C.navy} strokeWidth={10} />
          <text x={0} y={52} textAnchor="middle" fontSize={170} fontWeight={900} fill={C.terracotta}>
            „
          </text>
        </g>
      );
    case "pfeil":
      return <path d="M -80 50 L -20 -10 L 20 30 L 80 -40 M 40 -40 L 80 -40 L 80 0" fill="none" {...S} stroke={C.terracotta} strokeWidth={18} />;
    case "uhr":
      return (
        <g>
          <circle r={85} fill={C.white} stroke={C.navy} strokeWidth={12} />
          <path d="M 0 0 L 0 -50 M 0 0 L 38 22" {...S} />
        </g>
      );
    case "kamera":
      return (
        <g>
          <rect x={-90} y={-50} width={180} height={120} rx={20} fill={C.navy} />
          <rect x={-40} y={-75} width={80} height={35} rx={10} fill={C.navy} />
          <circle cy={10} r={40} fill={C.window} stroke={C.white} strokeWidth={10} />
        </g>
      );
    case "flamme":
      return (
        <g>
          <path d="M 0 -95 Q 70 -20 60 35 Q 50 90 0 92 Q -50 90 -60 35 Q -65 -10 -25 -45 Q -20 -5 0 5 Q 10 -40 0 -95 Z" fill={C.terracotta} />
          <path d="M 0 0 Q 35 35 25 60 Q 15 85 0 85 Q -15 85 -25 60 Q -30 35 0 0 Z" fill={C.sand} />
        </g>
      );
  }
};
