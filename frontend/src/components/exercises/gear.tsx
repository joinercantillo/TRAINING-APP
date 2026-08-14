import { Ani, type AnimDef } from './parts';

type GProps = { reduced: boolean; anims?: Record<string, AnimDef[]> };

const base = { stroke: 'currentColor', strokeLinecap: 'round' as const, fill: 'none' as const };

/** Pared vertical detrás de la figura */
export function GWall({ reduced, anims = {}, x = 22 }: GProps & { x?: number }) {
  return (
    <g {...base} strokeOpacity={0.4} strokeWidth={4}>
      <line x1={x} y1={14} x2={x} y2={96} />
      {anims.wall?.map((d, i) => (
        <Ani key={i} d={d} reduced={reduced} />
      ))}
    </g>
  );
}

/** Banco con patas */
export function GBench({ reduced, anims = {}, x = 26, y = 62, w = 68 }: GProps & { x?: number; y?: number; w?: number }) {
  const right = x + w;
  return (
    <g {...base} strokeOpacity={0.45} strokeWidth={4}>
      <line x1={x} y1={y} x2={right} y2={y} />
      <line x1={x + 6} y1={y} x2={x + 6} y2={y + 34} />
      <line x1={right - 6} y1={y} x2={right - 6} y2={y + 34} />
      {anims.bench?.map((d, i) => (
        <Ani key={i} d={d} reduced={reduced} />
      ))}
    </g>
  );
}

/** Cajón / caja para step-ups */
export function GBox({ reduced, anims = {}, x = 84, y = 62, s = 26 }: GProps & { x?: number; y?: number; s?: number }) {
  return (
    <g {...base} strokeOpacity={0.45} strokeWidth={4}>
      <rect x={x} y={y} width={s} height={94 - y} rx={2} />
      <line x1={x + 3} y1={y + 6} x2={x + s - 3} y2={y + 6} strokeOpacity={0.25} />
      {anims.box?.map((d, i) => (
        <Ani key={i} d={d} reduced={reduced} />
      ))}
    </g>
  );
}

/** Silla para sentadilla asistida */
export function GChair({ reduced, anims = {}, x = 86 }: GProps & { x?: number }) {
  return (
    <g {...base} strokeOpacity={0.45} strokeWidth={4}>
      <line x1={x} y1={54} x2={x + 14} y2={54} />
      <line x1={x} y1={54} x2={x} y2={78} />
      <line x1={x + 14} y1={54} x2={x + 14} y2={78} />
      <line x1={x} y1={78} x2={x + 14} y2={78} />
      <line x1={x} y1={54} x2={x - 6} y2={46} />
      {anims.chair?.map((d, i) => (
        <Ani key={i} d={d} reduced={reduced} />
      ))}
    </g>
  );
}

/** Barra con discos */
export function GBarbell({
  reduced,
  anims = {},
  x1 = 30,
  x2 = 90,
  y = 30,
}: GProps & { x1?: number; x2?: number; y?: number }) {
  const mid = (x1 + x2) / 2;
  return (
    <g {...base} strokeOpacity={0.55} strokeWidth={4}>
      <g>
        <line x1={x1} y1={y} x2={x2} y2={y} strokeOpacity={0.8} />
        <rect x={x1} y={y - 7} width={9} height={14} rx={2} strokeOpacity={0.5} />
        <rect x={x2 - 9} y={y - 7} width={9} height={14} rx={2} strokeOpacity={0.5} />
        <rect x={mid - 8} y={y - 5} width={16} height={10} rx={2} strokeOpacity={0.3} />
        {anims.bar?.map((d, i) => (
          <Ani key={i} d={d} reduced={reduced} />
        ))}
      </g>
    </g>
  );
}

/** Par de mancuernas en las manos */
export function GDumbbells({
  reduced,
  anims = {},
  l = [44, 54] as [number, number],
  r = [76, 54] as [number, number],
  horiz = false,
}: GProps & { l?: [number, number]; r?: [number, number]; horiz?: boolean }) {
  const bell = (p: [number, number]) =>
    horiz ? (
      <g>
        <line x1={p[0] - 10} y1={p[1]} x2={p[0] + 10} y2={p[1]} strokeOpacity={0.85} strokeWidth={4} />
        <rect x={p[0] - 8} y={p[1] - 2.5} width={5} height={5} />
        <rect x={p[0] + 3} y={p[1] - 2.5} width={5} height={5} />
      </g>
    ) : (
      <g>
        <line x1={p[0]} y1={p[1] - 10} x2={p[0]} y2={p[1] + 10} strokeOpacity={0.85} strokeWidth={4} />
        <rect x={p[0] - 2.5} y={p[1] - 8} width={5} height={5} />
        <rect x={p[0] - 2.5} y={p[1] + 3} width={5} height={5} />
      </g>
    );
  return (
    <g {...base}>
      <g>
        {bell(l)}
        {anims.dumbl?.map((d, i) => (
          <Ani key={i} d={d} reduced={reduced} />
        ))}
      </g>
      <g>
        {bell(r)}
        {anims.dumbr?.map((d, i) => (
          <Ani key={i} d={d} reduced={reduced} />
        ))}
      </g>
    </g>
  );
}

/** Kettlebell */
export function GKB({
  reduced,
  anims = {},
  p = [54, 62] as [number, number],
}: GProps & { p?: [number, number] }) {
  return (
    <g {...base} strokeOpacity={0.55} strokeWidth={4}>
      <g>
        <path d={`M ${p[0] - 9} ${p[1] - 12} q 9 -9 18 0`} fill="none" />
        <circle cx={p[0]} cy={p[1]} r={11} />
        {anims.bell?.map((d, i) => (
          <Ani key={i} d={d} reduced={reduced} />
        ))}
      </g>
    </g>
  );
}

/** Polea con cable y agarradera */
export function GCable({
  reduced,
  anims = {},
  x = 40,
  top = 10,
  handle = [x, 64] as [number, number],
}: GProps & { x?: number; top?: number; handle?: [number, number] }) {
  return (
    <g {...base} strokeOpacity={0.5} strokeWidth={4}>
      <g>
        <line x1={x} y1={top} x2={handle[0]} y2={handle[1]} />
        <rect x={handle[0] - 2} y={handle[1] - 3} width={14} height={6} rx={3} strokeOpacity={0.8} />
        <line x1={x} y1={top - 6} x2={x} y2={top} />
        <line x1={x - 6} y1={top} x2={x + 6} y2={top} />
        {anims.cable?.map((d, i) => (
          <Ani key={i} d={d} reduced={reduced} />
        ))}
      </g>
    </g>
  );
}

/** Barra de dominadas */
export function GPullup({ reduced, anims = {}, y = 14 }: GProps & { y?: number }) {
  return (
    <g {...base} strokeOpacity={0.5} strokeWidth={5}>
      <g>
        <line x1={24} y1={y} x2={96} y2={y} />
        <line x1={30} y1={y} x2={30} y2={y + 8} />
        <line x1={90} y1={y} x2={90} y2={y + 8} />
        {anims.bar?.map((d, i) => (
          <Ani key={i} d={d} reduced={reduced} />
        ))}
      </g>
    </g>
  );
}

/** Paralelas para fondos */
export function GParallel({ reduced, anims = {}, y = 34 }: GProps & { y?: number }) {
  return (
    <g {...base} strokeOpacity={0.5} strokeWidth={5}>
      <g>
        <line x1={40} y1={y} x2={40} y2={96} />
        <line x1={80} y1={y} x2={80} y2={96} />
        <line x1={38} y1={y - 4} x2={82} y2={y - 4} />
        {anims.bars?.map((d, i) => (
          <Ani key={i} d={d} reduced={reduced} />
        ))}
      </g>
    </g>
  );
}

/** Bicicleta estática */
export function GBike({ reduced, anims = {}, cx = 46 }: GProps & { cx?: number }) {
  return (
    <g {...base} strokeOpacity={0.45} strokeWidth={4}>
      <g>
        <line x1={cx - 18} y1={72} x2={cx + 2} y2={50} />
        <line x1={cx + 2} y1={50} x2={cx + 20} y2={66} />
        <line x1={cx + 20} y1={66} x2={cx - 18} y2={72} />
        <line x1={cx + 2} y1={50} x2={cx + 16} y2={30} />
        <line x1={cx + 16} y1={30} x2={cx + 28} y2={28} />
        <circle cx={cx - 18} cy={72} r={8} strokeOpacity={0.5} />
        <circle cx={cx + 20} cy={66} r={8} strokeOpacity={0.5} />
        <circle cx={cx + 2} cy={50} r={5} strokeOpacity={0.7} />
        <line x1={cx - 18} y1={72} x2={cx + 20} y2={66} />
        {anims.wheel?.map((d, i) => (
          <Ani key={i} d={d} reduced={reduced} />
        ))}
      </g>
    </g>
  );
}

/** Caminadora */
export function GTreadmill({ reduced, anims = {}, x = 20, y = 82 }: GProps & { x?: number; y?: number }) {
  return (
    <g {...base} strokeOpacity={0.45} strokeWidth={4}>
      <g>
        <line x1={x} y1={y} x2={x + 62} y2={y} />
        <line x1={x + 2} y1={y + 8} x2={x + 60} y2={y + 8} />
        <line x1={x + 62} y1={y} x2={x + 62} y2={y - 30} />
        <line x1={x + 52} y1={y - 30} x2={x + 70} y2={y - 30} />
        <line x1={x + 62} y1={y - 30} x2={x + 70} y2={y - 30} />
        {anims.belt?.map((d, i) => (
          <Ani key={i} d={d} reduced={reduced} />
        ))}
      </g>
    </g>
  );
}

/** Máquina de remo */
export function GRower({ reduced, anims = {}, x = 20, y = 84 }: GProps & { x?: number; y?: number }) {
  return (
    <g {...base} strokeOpacity={0.45} strokeWidth={4}>
      <g>
        <line x1={x} y1={y} x2={x + 62} y2={y} />
        <rect x={x + 12} y={y - 8} width={12} height={6} rx={2} strokeOpacity={0.6} />
        <line x1={x + 62} y1={y} x2={x + 62} y2={y - 16} />
        <line x1={x + 62} y1={y - 16} x2={x + 54} y2={y - 20} />
        {anims.oar?.map((d, i) => (
          <Ani key={i} d={d} reduced={reduced} />
        ))}
      </g>
    </g>
  );
}

/** Banda elástica (dos puntos de sujeción) */
export function GBand({
  reduced,
  anims = {},
  a = [90, 28] as [number, number],
  b = [72, 52] as [number, number],
}: GProps & { a?: [number, number]; b?: [number, number] }) {
  return (
    <g {...base} strokeOpacity={0.5} strokeWidth={4}>
      <g>
        <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
        <line x1={b[0]} y1={b[1]} x2={b[0] - 8} y2={b[1] - 2} strokeOpacity={0.8} />
        {anims.band?.map((d, i) => (
          <Ani key={i} d={d} reduced={reduced} />
        ))}
      </g>
    </g>
  );
}
