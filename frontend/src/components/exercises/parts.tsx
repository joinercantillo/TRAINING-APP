import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';

export type Pt = [number, number];

export type Limbs = {
  head: Pt;
  shoulder: Pt;
  elbowL: Pt;
  handL: Pt;
  elbowR: Pt;
  handR: Pt;
  hip: Pt;
  kneeL: Pt;
  footL: Pt;
  kneeR: Pt;
  footR: Pt;
};

export type AnimDef = {
  kind: 'r' | 't' | 's';
  frames: number[][];
  dur: number;
  begin?: number;
  keyTimes?: number[];
  repeat?: number;
};

export type Part =
  | 'head'
  | 'torso'
  | 'armL'
  | 'armLf'
  | 'armR'
  | 'armRf'
  | 'legL'
  | 'legLf'
  | 'legR'
  | 'legRf';

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

export function Ani({ d, reduced }: { d: AnimDef; reduced: boolean }) {
  if (reduced) return null;
  const type = d.kind === 'r' ? 'rotate' : d.kind === 't' ? 'translate' : 'scale';
  const values = d.frames.map((f) => f.join(' ')).join(';');
  const kt = d.keyTimes ?? d.frames.map((_, i) => i / (d.frames.length - 1));
  const ks = d.frames
    .slice(1)
    .map(() => '0.45 0 0.55 1')
    .join(';');
  return (
    <animateTransform
      attributeName="transform"
      type={type}
      values={values}
      keyTimes={kt.join(';')}
      keySplines={ks}
      calcMode="spline"
      dur={`${d.dur}s`}
      begin={d.begin != null ? `${d.begin}s` : '0s'}
      repeatCount={d.repeat ?? 'indefinite'}
    />
  );
}

export const R = (c: Pt, a: number[], dur: number, begin?: number, keyTimes?: number[]): AnimDef => ({
  kind: 'r',
  frames: a.map((deg) => [deg, c[0], c[1]]),
  dur,
  begin,
  keyTimes,
});

export const T = (
  frames: [number, number][],
  dur: number,
  begin?: number,
  keyTimes?: number[],
): AnimDef => ({
  kind: 't',
  frames: frames.map((f) => [f[0], f[1]]),
  dur,
  begin,
  keyTimes,
});

export const S = (
  frames: [number, number][],
  dur: number,
  begin?: number,
  keyTimes?: number[],
): AnimDef => ({
  kind: 's',
  frames: frames.map((f) => [f[0], f[1]]),
  dur,
  begin,
  keyTimes,
});

export function Ground({
  y = 98,
  x1 = 16,
  x2 = 104,
  o = 0.25,
}: {
  y?: number;
  x1?: number;
  x2?: number;
  o?: number;
}) {
  return (
    <line x1={x1} y1={y} x2={x2} y2={y} stroke="currentColor" strokeOpacity={o} strokeWidth={2} />
  );
}

export function Body({
  b,
  anims = {},
  body,
  reduced,
  sw = 5,
  headR = 7,
  style,
}: {
  b: Limbs;
  anims?: Partial<Record<Part, AnimDef[]>>;
  body?: AnimDef[];
  reduced: boolean;
  sw?: number;
  headR?: number;
  style?: CSSProperties;
}) {
  const grp = (id: Part, kids: ReactNode) => (
    <g key={id}>
      {kids}
      {anims[id]?.map((d, i) => (
        <Ani key={i} d={d} reduced={reduced} />
      ))}
    </g>
  );
  const seg = (a: Pt, c: Pt) => <line x1={a[0]} y1={a[1]} x2={c[0]} y2={c[1]} />;
  return (
    <g style={style}>
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={sw} fill="none">
        {grp('head', (
          <circle
            cx={b.head[0]}
            cy={b.head[1]}
            r={headR}
            fill="currentColor"
            fillOpacity={0.13}
            strokeWidth={sw - 1}
          />
        ))}
        {grp('torso', seg(b.shoulder, b.hip))}
        {grp('armL', seg(b.shoulder, b.elbowL))}
        {grp('armLf', seg(b.elbowL, b.handL))}
        {grp('armR', seg(b.shoulder, b.elbowR))}
        {grp('armRf', seg(b.elbowR, b.handR))}
        {grp('legL', seg(b.hip, b.kneeL))}
        {grp('legLf', seg(b.kneeL, b.footL))}
        {grp('legR', seg(b.hip, b.kneeR))}
        {grp('legRf', seg(b.kneeR, b.footR))}
      </g>
      {body?.map((d, i) => (
        <Ani key={i} d={d} reduced={reduced} />
      ))}
    </g>
  );
}

/* ===================== Poses base ===================== */

export const P: Record<string, Limbs> = {
  // Vista frontal, brazos colgando
  stand: {
    head: [60, 17],
    shoulder: [60, 31],
    elbowL: [50, 41],
    handL: [44, 53],
    elbowR: [70, 41],
    handR: [76, 53],
    hip: [60, 51],
    kneeL: [56, 70],
    footL: [53, 91],
    kneeR: [64, 70],
    footR: [67, 91],
  },
  // Brazos extendidos a los lados
  standWideArms: {
    head: [60, 17],
    shoulder: [60, 31],
    elbowL: [42, 38],
    handL: [32, 44],
    elbowR: [78, 38],
    handR: [88, 44],
    hip: [60, 51],
    kneeL: [56, 70],
    footL: [53, 91],
    kneeR: [64, 70],
    footR: [67, 91],
  },
  // Postura sumo (pies anchos)
  sumo: {
    head: [60, 17],
    shoulder: [60, 31],
    elbowL: [48, 41],
    handL: [42, 53],
    elbowR: [72, 41],
    handR: [78, 53],
    hip: [60, 52],
    kneeL: [48, 74],
    footL: [40, 93],
    kneeR: [72, 74],
    footR: [80, 93],
  },
  // Sentadilla en cuclillas (posición baja)
  squatLow: {
    head: [60, 36],
    shoulder: [60, 46],
    elbowL: [45, 58],
    handL: [43, 66],
    elbowR: [75, 58],
    handR: [77, 66],
    hip: [60, 62],
    kneeL: [45, 82],
    footL: [43, 93],
    kneeR: [75, 82],
    footR: [77, 93],
  },
  // Zancada (vista lateral, pierna derecha al frente)
  lungeR: {
    head: [66, 24],
    shoulder: [66, 38],
    elbowL: [62, 50],
    handL: [60, 60],
    elbowR: [70, 50],
    handR: [72, 60],
    hip: [66, 56],
    kneeL: [74, 72],
    footL: [80, 90],
    kneeR: [56, 72],
    footR: [50, 92],
  },
  // Tablón/plancha lateral (vista lateral derecha)
  prone: {
    head: [86, 50],
    shoulder: [76, 50],
    elbowL: [72, 56],
    handL: [72, 64],
    elbowR: [72, 56],
    handR: [72, 64],
    hip: [56, 50],
    kneeL: [46, 52],
    footL: [38, 62],
    kneeR: [46, 52],
    footR: [38, 62],
  },
  // Boca arriba, rodillas flexionadas (crunch, glute bridge, dead bug)
  supine: {
    head: [38, 56],
    shoulder: [48, 54],
    elbowL: [50, 62],
    handL: [48, 68],
    elbowR: [46, 62],
    handR: [44, 68],
    hip: [68, 54],
    kneeL: [82, 64],
    footL: [80, 72],
    kneeR: [82, 64],
    footR: [80, 72],
  },
  // Boca abajo (superman, nadadores, Y raise)
  faceDown: {
    head: [84, 40],
    shoulder: [74, 42],
    elbowL: [68, 44],
    handL: [64, 46],
    elbowR: [70, 44],
    handR: [66, 46],
    hip: [54, 44],
    kneeL: [46, 44],
    footL: [38, 44],
    kneeR: [46, 44],
    footR: [38, 44],
  },
  // Cuatro apoyos (gato-vaca, pájaro-perro, oso)
  allFours: {
    head: [88, 34],
    shoulder: [78, 40],
    elbowL: [74, 54],
    handL: [74, 62],
    elbowR: [74, 54],
    handR: [74, 62],
    hip: [52, 40],
    kneeL: [44, 54],
    footL: [36, 62],
    kneeR: [44, 54],
    footR: [36, 62],
  },
  // Plancha lateral (de lado)
  sidePlank: {
    head: [56, 24],
    shoulder: [64, 34],
    elbowL: [66, 48],
    handL: [66, 60],
    elbowR: [66, 48],
    handR: [66, 60],
    hip: [82, 38],
    kneeL: [94, 52],
    footL: [100, 62],
    kneeR: [94, 52],
    footR: [100, 62],
  },
  // Sentado con piernas extendidas (estiramiento isquio, vista lateral)
  seatedLegs: {
    head: [60, 26],
    shoulder: [62, 38],
    elbowL: [56, 50],
    handL: [52, 62],
    elbowR: [70, 50],
    handR: [76, 62],
    hip: [64, 58],
    kneeL: [74, 64],
    footL: [84, 64],
    kneeR: [74, 64],
    footR: [84, 64],
  },
  // Sentado frontal con rodillas abiertas (mariposa, giros rusos)
  seatedFront: {
    head: [60, 22],
    shoulder: [60, 36],
    elbowL: [51, 46],
    handL: [45, 56],
    elbowR: [69, 46],
    handR: [75, 56],
    hip: [60, 56],
    kneeL: [44, 78],
    footL: [52, 86],
    kneeR: [76, 78],
    footR: [68, 86],
  },
  // Arrodillado (postura del niño, vista lateral)
  kneel: {
    head: [66, 34],
    shoulder: [64, 48],
    elbowL: [60, 60],
    handL: [56, 72],
    elbowR: [68, 60],
    handR: [72, 72],
    hip: [62, 66],
    kneeL: [56, 80],
    footL: [50, 84],
    kneeR: [68, 80],
    footR: [74, 84],
  },
  // Colgado de barra (dominadas, vista frontal)
  hang: {
    head: [60, 56],
    shoulder: [60, 44],
    elbowL: [56, 30],
    handL: [60, 22],
    elbowR: [64, 30],
    handR: [60, 22],
    hip: [60, 68],
    kneeL: [56, 84],
    footL: [53, 98],
    kneeR: [64, 84],
    footR: [67, 98],
  },
  // Tronco inclinado (remo, RDL, peso muerto, swing)
  bentOver: {
    head: [76, 26],
    shoulder: [70, 34],
    elbowL: [60, 44],
    handL: [54, 54],
    elbowR: [60, 44],
    handR: [54, 54],
    hip: [42, 46],
    kneeL: [42, 68],
    footL: [37, 92],
    kneeR: [47, 68],
    footR: [52, 92],
  },
  // Acostado en banco (press de banca, vista lateral)
  benchLying: {
    head: [38, 50],
    shoulder: [48, 48],
    elbowL: [50, 58],
    handL: [48, 66],
    elbowR: [46, 58],
    handR: [44, 66],
    hip: [68, 48],
    kneeL: [76, 56],
    footL: [80, 62],
    kneeR: [76, 56],
    footR: [80, 62],
  },
  // Sentado en bicicleta
  bike: {
    head: [52, 34],
    shoulder: [54, 46],
    elbowL: [46, 54],
    handL: [40, 52],
    elbowR: [62, 54],
    handR: [68, 52],
    hip: [58, 64],
    kneeL: [50, 74],
    footL: [44, 70],
    kneeR: [66, 74],
    footR: [72, 70],
  },
  // Caminando en caminadora
  treadmill: {
    head: [60, 30],
    shoulder: [60, 42],
    elbowL: [52, 52],
    handL: [46, 60],
    elbowR: [68, 52],
    handR: [74, 60],
    hip: [60, 62],
    kneeL: [56, 80],
    footL: [52, 92],
    kneeR: [64, 80],
    footR: [68, 92],
  },
  // Sentado en remo
  rower: {
    head: [56, 30],
    shoulder: [58, 42],
    elbowL: [50, 52],
    handL: [44, 62],
    elbowR: [66, 52],
    handR: [72, 62],
    hip: [60, 62],
    kneeL: [52, 78],
    footL: [48, 90],
    kneeR: [68, 78],
    footR: [72, 90],
  },
};
