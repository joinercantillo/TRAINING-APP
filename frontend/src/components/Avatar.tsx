import { useMemo } from 'react';
import { fmtCm, round } from '../lib/format';
import { clsx } from './ui';

export interface BodyData {
  heightCm?: number;
  weightKg?: number;
  waistCm?: number;
  chestCm?: number;
  hipCm?: number;
  armCm?: number;
  thighCm?: number;
  bodyFatPct?: number;
  gender?: 'male' | 'female' | 'other';
  bmi?: number;
}

export const TONE_PALETTES: Record<string, { skin: string; skinDark: string; accent: string }> = {
  default: { skin: '#e8b88a', skinDark: '#c99769', accent: '#34d399' },
  'latte': { skin: '#f0cba4', skinDark: '#d3a87e', accent: '#34d399' },
  'mocha': { skin: '#b97f52', skinDark: '#9a6238', accent: '#34d399' },
  'espresso': { skin: '#7c4f32', skinDark: '#5f3a24', accent: '#34d399' },
  'olive': { skin: '#c9a66b', skinDark: '#a9854c', accent: '#34d399' },
  'honey': { skin: '#e0ac69', skinDark: '#c08d4a', accent: '#34d399' },
};

export function toBodyData(input?: Partial<BodyData> | null): BodyData {
  const heightCm = input?.heightCm;
  const weightKg = input?.weightKg;
  const computedBmi = heightCm && weightKg ? round(weightKg / (heightCm / 100) ** 2, 1) : undefined;
  return {
    heightCm,
    weightKg,
    waistCm: input?.waistCm,
    chestCm: input?.chestCm,
    hipCm: input?.hipCm,
    armCm: input?.armCm,
    thighCm: input?.thighCm,
    bodyFatPct: input?.bodyFatPct,
    gender: input?.gender,
    bmi: input?.bmi ?? computedBmi,
  };
}

export function useAvatarState(body?: BodyData | null) {
  return useMemo(() => {
    const data = body ?? {};
    const thickness = data.bmi == null ? 1 : Math.min(1.7, Math.max(0.55, ((data.bmi - 17) / 20) * 1.6 + 0.6));
    const heightCm = data.heightCm ?? 170;
    const hScale = heightCm / 170;
    const shoulderW = (47 + 6 * thickness) * hScale;
    const waistW = (30 + 10 * thickness) * hScale;
    const hipW = (37 + 8 * thickness) * hScale;
    const isFemale = data.gender === 'female';
    return { data, thickness, hScale, shoulderW, waistW, hipW, isFemale };
  }, [body]);
}

export function Avatar({
  size = 'md',
  palette = 'default',
  body,
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  palette?: string;
  body?: BodyData;
  className?: string;
}) {
  const st = useAvatarState(body);
  const tone = TONE_PALETTES[palette] ?? TONE_PALETTES.default;

  if (size === 'sm') {
    return (
      <div className={clsx('relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-b from-slate-800 to-slate-900 ring-1 ring-slate-700', className)}>
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <circle cx="50" cy="38" r="24" fill={tone.skin} />
          <path d="M14 100 C14 74 86 74 86 100 Z" fill={tone.skinDark} />
        </svg>
      </div>
    );
  }

  const H = 200;
  const { shoulderW, waistW, hipW, isFemale } = st;
  const cxm = 100;
  const headCy = 52;
  const torsoTop = 80;
  const waistY = 152;
  const hipY = 205;
  const legSplit = 212;
  const footY = H - 18;

  const hipWEff = isFemale ? hipW : hipW * 0.94;
  const shoulderWEff = isFemale ? shoulderW * 0.9 : shoulderW;

  // Torso path: left shoulder -> waist -> hip -> crotch, mirrored
  const torsoPath = [
    `M ${cxm - shoulderWEff} ${torsoTop}`,
    `C ${cxm - shoulderWEff * 0.85} ${waistY - 26}, ${cxm - waistW} ${waistY - 6}, ${cxm - waistW} ${waistY}`,
    `C ${cxm - waistW} ${waistY + 6}, ${cxm - hipWEff * 0.96} ${hipY - 8}, ${cxm - hipWEff} ${hipY}`,
    `C ${cxm - hipWEff * 0.94} ${hipY + 4}, ${cxm - 9} ${legSplit + 14}, ${cxm} ${legSplit + 22}`,
    `C ${cxm + 9} ${legSplit + 14}, ${cxm + hipWEff * 0.94} ${hipY + 4}, ${cxm + hipWEff} ${hipY}`,
    `C ${cxm + hipWEff * 0.96} ${hipY - 8}, ${cxm + waistW} ${waistY + 6}, ${cxm + waistW} ${waistY}`,
    `C ${cxm + waistW} ${waistY - 6}, ${cxm + shoulderWEff * 0.85} ${waistY - 26}, ${cxm + shoulderWEff} ${torsoTop}`,
    'Z',
  ].join(' ');

  // Arms: from shoulder to mid-thigh, slight gap
  const armPath = (side: 1 | -1) => {
    const s = side;
    const sx = cxm + s * (shoulderWEff * 0.82);
    return [
      `M ${sx} ${torsoTop - 4}`,
      `C ${sx + s * 8} ${torsoTop + 22}, ${sx + s * 11} ${hipY - 30}, ${sx + s * 9} ${hipY - 4}`,
      `L ${sx + s * 5} ${hipY - 4}`,
      `C ${sx + s * 7} ${hipY - 34}, ${sx + s * 4} ${torsoTop + 22}, ${sx} ${torsoTop - 8}`,
      'Z',
    ].join(' ');
  };

  return (
    <div className={clsx('relative', className)}>
      <svg viewBox={`0 0 ${H} ${H}`} className="w-full max-w-[280px]" role="img" aria-label="Silueta corporal">
        <defs>
          <linearGradient id="torsoGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tone.skin} />
            <stop offset="100%" stopColor={tone.skinDark} />
          </linearGradient>
        </defs>

        {/* shadow */}
        <ellipse cx="100" cy={footY + 10} rx="52" ry="6" fill="rgba(0,0,0,0.35)" />

        {/* arms */}
        <path d={armPath(-1)} fill={tone.skin} />
        <path d={armPath(1)} fill={tone.skin} />

        {/* legs */}
        <path d={[`M ${cxm - hipWEff * 0.8} ${hipY}`, `C ${cxm - hipWEff * 0.78} ${hipY + 20}, ${cxm - 15} ${legSplit + 30}, ${cxm - 14} ${footY}`, `L ${cxm - 4} ${footY}`, `L ${cxm - 6} ${hipY}`, 'Z'].join(' ')} fill={tone.skinDark} />
        <path d={[`M ${cxm + hipWEff * 0.8} ${hipY}`, `C ${cxm + hipWEff * 0.78} ${hipY + 20}, ${cxm + 15} ${legSplit + 30}, ${cxm + 14} ${footY}`, `L ${cxm + 4} ${footY}`, `L ${cxm + 6} ${hipY}`, 'Z'].join(' ')} fill={tone.skinDark} />

        {/* torso */}
        <path d={torsoPath} fill="url(#torsoGrad)" />

        {/* neck */}
        <path d={`M ${cxm - 11} 74 L ${cxm + 11} 74 L ${cxm + 9} ${torsoTop - 2} L ${cxm - 9} ${torsoTop - 2} Z`} fill={tone.skin} />

        {/* head */}
        <circle cx={cxm} cy={headCy} r="26" fill={tone.skin} />

        {/* waist highlight band for fat area */}
        {st.data.bodyFatPct != null && st.data.bodyFatPct > 18 && (
          <ellipse cx={cxm} cy={waistY - 4} rx={waistW * 0.92} ry="26" fill="rgba(255,255,255,0.12)" />
        )}
      </svg>

      {size === 'lg' && (
        <div className="pointer-events-none absolute inset-0 m-auto flex w-full max-w-[280px] flex-col items-center justify-between py-3">
          {st.data.waistCm != null && (
            <div className="absolute left-0 top-[42%] rounded-full bg-slate-950/70 px-2.5 py-1 text-xs font-semibold text-brand-400 ring-1 ring-brand-500/30 backdrop-blur">
              Cintura {fmtCm(st.data.waistCm)}
            </div>
          )}
          {st.data.chestCm != null && (
            <div className="absolute right-0 top-[32%] rounded-full bg-slate-950/70 px-2.5 py-1 text-xs font-semibold text-brand-400 ring-1 ring-brand-500/30 backdrop-blur">
              Pecho {fmtCm(st.data.chestCm)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
