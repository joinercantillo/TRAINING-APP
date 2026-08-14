import type { CSSProperties } from 'react';
import { clsx } from './ui';

type Variant = 'push' | 'pull' | 'squat' | 'hinge' | 'lunge' | 'core' | 'mobility' | 'balance' | 'cardio' | 'stretch' | 'strength';

const SIZES = {
  sm: 'h-10 w-10',
  md: 'h-14 w-14',
  lg: 'h-28 w-28',
};

const ORIGINS: Record<string, CSSProperties> = {
  fig: { transformBox: 'view-box', transformOrigin: '60px 92px' },
  body: { transformBox: 'view-box', transformOrigin: '60px 57px' },
  armL: { transformBox: 'view-box', transformOrigin: '53px 36px' },
  armR: { transformBox: 'view-box', transformOrigin: '67px 36px' },
  legL: { transformBox: 'view-box', transformOrigin: '56px 57px' },
  legR: { transformBox: 'view-box', transformOrigin: '64px 57px' },
};

const PATTERN_VARIANTS: Record<string, Variant> = {
  push: 'push',
  pull: 'pull',
  squat: 'squat',
  hinge: 'hinge',
  lunge: 'lunge',
  core: 'core',
  mobility: 'mobility',
  balance: 'balance',
  cardio: 'cardio',
};

function variantOf(exercise?: { pattern?: string | null; type?: string | null }): Variant {
  const p = exercise?.pattern;
  if (p && PATTERN_VARIANTS[p]) return PATTERN_VARIANTS[p];
  const t = exercise?.type;
  if (t === 'stretch') return 'stretch';
  if (t === 'cardio') return 'cardio';
  if (t === 'mobility') return 'mobility';
  if (t === 'balance') return 'balance';
  if (t === 'core') return 'core';
  return 'strength';
}

type Media = { gif?: string | null; video?: string | null; image?: string | null; source?: string | null };

function parseMedia(raw?: string | null): Media | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Media;
    if (typeof parsed !== 'object' || parsed === null) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function ExerciseAnimation({
  exercise,
  size = 'md',
  className,
}: {
  exercise?: { pattern?: string | null; type?: string | null; media?: string | null };
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const variant = variantOf(exercise);
  const media = parseMedia(exercise?.media);
  const src = media?.gif ?? media?.image;
  const containerClass = clsx(
    'flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-900/80 ring-1 ring-slate-800',
    SIZES[size],
    className
  );

  if (src) {
    return (
      <div className={containerClass} title={exercise?.type ? `Tipo: ${exercise.type}` : undefined}>
        <img
          src={src}
          alt={exercise?.type ?? 'Ejercicio'}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={containerClass}
      title={exercise?.type ? `Tipo: ${exercise.type}` : undefined}
    >
      <svg
        viewBox="0 0 120 120"
        data-variant={variant}
        className="fx-svg h-full w-full p-1 text-brand-300"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      >
        <line x1="24" y1="98" x2="96" y2="98" strokeOpacity="0.25" strokeWidth="2" />
        <g className="fx-fig" style={ORIGINS.fig}>
          <g className="fx-body" style={ORIGINS.body}>
            <circle cx="60" cy="24" r="9" />
            <rect x="52" y="33" width="16" height="24" rx="7" />
            <g className="fx-arm-l" style={ORIGINS.armL}>
              <line x1="53" y1="36" x2="43" y2="50" />
            </g>
            <g className="fx-arm-r" style={ORIGINS.armR}>
              <line x1="67" y1="36" x2="77" y2="50" />
            </g>
          </g>
          <g className="fx-leg-l" style={ORIGINS.legL}>
            <line x1="56" y1="57" x2="50" y2="90" />
            <line x1="50" y1="90" x2="44" y2="92" />
          </g>
          <g className="fx-leg-r" style={ORIGINS.legR}>
            <line x1="64" y1="57" x2="70" y2="90" />
            <line x1="70" y1="90" x2="76" y2="92" />
          </g>
        </g>
      </svg>
    </div>
  );
}
