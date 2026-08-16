import type { Exercise, HealthCondition } from '@prisma/client';
import { GOAL_LABELS, EXPERIENCE_LABELS } from '../../../lib/constants';
import { prisma } from '../../../lib/prisma';
import { buildSafetyRules, exerciseTouchesZone } from './safety';
import { exerciseScore } from './scoring';
import {
  GOAL_PROFILES,
  LEVEL_WEIGHT,
  PHASE_ORDER,
  type GeneratedWorkout,
  type GenerationContext,
  type Goal,
  type Phase,
  type SelectedExercise,
} from './types';

const IMPACT_EXERCISES = new Set(['burpees', 'jumping_jacks', 'mountain_climbers', 'box_jumps', 'high_knees']);

function isCandidateAllowed(ex: Exercise, ctx: GenerationContext, rules: ReturnType<typeof buildSafetyRules>, isChild: boolean, isSenior: boolean): boolean {
  // Equipamiento
  const eq = ex.equipment ?? 'none';
  if (eq !== 'none' && eq !== 'bodyweight' && !ctx.equipment.includes(eq)) return false;
  if (rules.excludeEquipment.has(eq)) return false;

  // Lugar
  if (ex.place && ex.place !== 'any' && ex.place !== ctx.place) return false;

  // Seguridad por condiciones
  const pattern = ex.pattern ?? '';
  if (rules.excludedPatterns.has(pattern)) return false;
  if (rules.excludedTypes.has(ex.type)) return false;
  if (rules.excludeImpact && (IMPACT_EXERCISES.has(ex.slug) || ex.difficulty >= 4)) return false;
  if (ex.difficulty > rules.maxDifficulty) return false;
  if (ex.contraindications) {
    const contra = ex.contraindications.split(',').map((c) => c.trim()).filter(Boolean);
    for (const c of contra) if (ctx.conditions?.includes(c)) return false;
  }
  // Zonas corporales con dolor/lesión: excluir ejercicios que las estresan
  if (exerciseTouchesZone(ex, rules.excludedZones)) return false;

  // Nivel de experiencia: no recomendar muy por encima del usuario
  if (ctx.level === 'beginner' && LEVEL_WEIGHT[ex.level as keyof typeof LEVEL_WEIGHT] > 2) return false;
  if (ctx.level === 'intermediate' && ex.level === 'advanced' && ex.difficulty >= 5) return false;

  // Edad: menores solo sin carga y baja dificultad
  if (isChild) {
    if (eq !== 'none' && eq !== 'bodyweight') return false;
    if (ex.difficulty > 2) return false;
  }
  // Adultos mayores / bajo impacto
  if (isSenior) {
    if (ex.difficulty > 2) return false;
    if (IMPACT_EXERCISES.has(ex.slug)) return false;
  }

  return true;
}

interface PickOpts {
  pool: Exercise[];
  ctx: GenerationContext;
  chosenMuscles: Map<string, number>;
  chosenIds: Set<string>;
  pattern?: string;
  types?: string[];
  maxDifficulty?: number;
}

function pickBest(opts: PickOpts): Exercise | null {
  const { pool, ctx, chosenMuscles, chosenIds } = opts;
  const candidates = pool.filter((ex) => {
    if (opts.chosenIds.has(ex.id)) return false;
    if (opts.pattern && ex.pattern !== opts.pattern) return false;
    if (opts.types && opts.types.length && !opts.types.includes(ex.type)) return false;
    if (opts.maxDifficulty != null && ex.difficulty > opts.maxDifficulty) return false;
    return true;
  });
  if (candidates.length === 0) return null;

  // Variedad: evaluar candidatos y elegir con un pequeño componente aleatorio
  // para evitar que las rutinas salgan siempre con los mismos ejercicios.
  const scored = candidates
    .map((ex) => ({ ex, s: exerciseScore({ exercise: ex, ctx, chosenMuscles }) }))
    .sort((a, b) => b.s - a.s);

  const top = scored[0].s;
  const nearTop = scored.filter((x) => x.s >= top - 0.05);
  const pick = nearTop[Math.floor(Math.random() * nearTop.length)];
  return pick?.ex ?? scored[0].ex;
}

function registerMuscles(ex: Exercise, chosenMuscles: Map<string, number>) {
  const muscles = [...ex.primaryMuscles.split(','), ...(ex.secondaryMuscles ?? '').split(',')].map((m) => m.trim()).filter(Boolean);
  for (const m of muscles) chosenMuscles.set(m, (chosenMuscles.get(m) ?? 0) + 1);
}

function parseRepUpper(reps: string): number | null {
  const m = reps.match(/(\d+)/g);
  if (!m) return null;
  return Math.max(...m.map(Number));
}

function estimateExerciseSeconds(ex: SelectedExercise): number {
  if (ex.exercise.type === 'cardio') {
    return (ex.exercise.defaultDurationSec ?? 180) + ex.restSeconds;
  }
  const repSecs = ex.reps.includes('s') ? 45 : 50;
  return ex.sets * repSecs + (ex.sets - 1) * ex.restSeconds + 30;
}

async function loadProgressionHints(userId: string, exerciseId: string, targetReps: number): Promise<string | undefined> {
  const lastSets = await prisma.workoutSet.findMany({
    where: { userId, exerciseId, repsDone: { not: null } },
    orderBy: { workoutSession: { startedAt: 'desc' } },
    take: 6,
    include: { workoutSession: { select: { difficultyRating: true } } },
  });
  if (lastSets.length === 0) return undefined;
  const lastSessionRating = lastSets[0].workoutSession.difficultyRating;
  const bestReps = Math.max(...lastSets.map((s) => s.repsDone ?? 0));
  if (lastSessionRating != null && lastSessionRating >= 4) {
    return 'La última vez este ejercicio te resultó difícil: reduce carga y prioriza técnica.';
  }
  if (bestReps >= targetReps) {
    const bump = targetReps <= 10 ? targetReps + 2 : Math.round(targetReps * 1.1);
    return `Progresión: completaste ${bestReps} repeticiones la última vez. Intenta ${bump} esta sesión.`;
  }
  return undefined;
}

function buildName(goal: Goal, level: string, duration: number): string {
  const goalName = GOAL_LABELS[goal] ?? 'Entrenamiento';
  const levelName = EXPERIENCE_LABELS[level] ?? level;
  return `${goalName} · ${levelName} · ${duration} min`;
}

function buildConfidence(ctx: GenerationContext, hasMeasurements: boolean, hasWeightData: boolean): { confidence: number; label: 'Alta' | 'Media' | 'Baja'; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];
  if (ctx.goal && ctx.level) {
    score += 0.3;
    reasons.push('Objetivo y nivel definidos.');
  }
  if (ctx.equipment.length > 0) {
    score += 0.2;
    reasons.push('Equipamiento conocido.');
  }
  if (ctx.timeMinutes > 0) {
    score += 0.1;
    reasons.push('Tiempo por sesión definido.');
  }
  if (hasMeasurements) {
    score += 0.15;
    reasons.push('Cuentas con medidas corporales.');
  } else {
    reasons.push('Sin medidas corporales registradas.');
  }
  if (ctx.measurements && Object.keys(ctx.measurements).length > 0) {
    score += 0.05;
    reasons.push('Se ajusta la intensidad con tus medidas corporales.');
  }
  if (ctx.bmi != null) {
    score += 0.05;
    const bmiLabel = ctx.bmi >= 30 ? 'sobrepeso alto' : ctx.bmi >= 27 ? 'sobrepeso' : ctx.bmi < 18.5 ? 'peso bajo' : 'peso saludable';
    reasons.push(`IMC ${ctx.bmi.toFixed(1)} (${bmiLabel}): intensidad y ejercicios ajustados.`);
  }
  if (hasWeightData) {
    score += 0.15;
    reasons.push('Con historial de peso.');
  } else {
    reasons.push('Sin historial de peso.');
  }
  if (ctx.fatigue != null || ctx.energy != null) {
    score += 0.1;
    reasons.push('Estado diario registrado.');
  }
  const rounded = Math.min(1, Math.max(0.2, score));
  const label = rounded >= 0.8 ? 'Alta' : rounded >= 0.5 ? 'Media' : 'Baja';
  return { confidence: rounded, label, reasons };
}

export async function generateWorkout(rawCtx: Omit<GenerationContext, 'mode'> & { mode?: string }, conditions: HealthCondition[]): Promise<GeneratedWorkout> {
  const ctx: GenerationContext = { ...rawCtx, mode: (rawCtx.mode as GenerationContext['mode']) ?? 'full' };
  const isChild = ctx.age != null && ctx.age < 15;
  const isSenior = (ctx.age != null && ctx.age >= 65) || ctx.lowImpact;
  const rules = buildSafetyRules(conditions);
  const goal: Goal = isChild ? 'general' : ctx.goal;

  const all = await prisma.exercise.findMany({ where: { isActive: true } });
  const pool = all.filter((ex) => isCandidateAllowed(ex, ctx, rules, isChild, isSenior));

  const [hasMeasurements, weightCount] = await Promise.all([
    prisma.progressRecord.count({ where: { userId: ctx.userId } }),
    prisma.weightRecord.count({ where: { userId: ctx.userId } }),
  ]);

  const confidence = buildConfidence(ctx, hasMeasurements > 0, weightCount > 0);
  const profile = GOAL_PROFILES[goal];

  const chosenMuscles = new Map<string, number>();
  const chosenIds = new Set<string>();
  const result: SelectedExercise[] = [];
  const selected: Exercise[] = [];

  const doPick = (opts: Omit<PickOpts, 'pool' | 'ctx' | 'chosenMuscles' | 'chosenIds'>): Exercise | null => {
    const ex = pickBest({ pool, ctx, chosenMuscles, chosenIds, ...opts });
    if (ex) {
      chosenIds.add(ex.id);
      selected.push(ex);
      registerMuscles(ex, chosenMuscles);
    }
    return ex;
  };

  const levelSets = Math.max(profile.sets - (ctx.level === 'beginner' ? 1 : 0), 2);
  const isStrengthHeavy = ['gain_strength', 'gain_muscle', 'recomp'].includes(goal);
  const isQuick = ctx.mode === 'quick';

  // ---------- FASE: CALENTAMIENTO ----------
  const warmupCount = isQuick ? 2 : ctx.timeMinutes <= 20 ? 2 : 3;
  for (let i = 0; i < warmupCount; i++) {
    const ex = doPick({ types: ['mobility', 'stretch', 'balance'], maxDifficulty: 2 });
    if (ex) {
      result.push({
        exercise: ex,
        phase: 'warmup',
        sets: 1,
        reps: '30-45s',
        restSeconds: 10,
        notes: 'Sin forzar: prepara las articulaciones con movilidad.',
        score: 0,
      });
    }
  }

  // ---------- FASE: PRINCIPAL ----------
  const mainBudgetSeconds = ctx.timeMinutes * 60 * 0.5;
  let mainPatterns = Object.entries(profile.patterns)
    .filter(([, w]) => w >= (isStrengthHeavy ? 0.6 : 0.5))
    .sort((a, b) => b[1] - a[1])
    .map(([p]) => p);

  // Modo "no sé qué hacer": empezar por los patrones menos entrenados recientemente
  if (ctx.mode === 'no-idea') {
    mainPatterns = [...mainPatterns].sort((a, b) => {
      const ca = ctx.recentPatternCounts?.get(a) ?? 0;
      const cb = ctx.recentPatternCounts?.get(b) ?? 0;
      return ca - cb;
    });
  }

  const mainExercises: SelectedExercise[] = [];
  let usedSeconds = 0;

  // Fuerza/hipertrofia: priorizar compuestos por patrón
  if (isStrengthHeavy) {
    for (const pattern of mainPatterns) {
      const ex = doPick({ pattern, maxDifficulty: ctx.level === 'beginner' ? 3 : undefined });
      if (ex) {
        const se: SelectedExercise = {
          exercise: ex,
          phase: 'main',
          sets: levelSets,
          reps: profile.reps,
          restSeconds: profile.rest,
          score: exerciseScore({ exercise: ex, ctx, chosenMuscles }),
        };
        mainExercises.push(se);
        usedSeconds += estimateExerciseSeconds(se);
      }
      if (usedSeconds >= mainBudgetSeconds) break;
    }
  } else {
    // Quema grasa / resistencia / condición: circuito full body + cardio
    let countTarget = ctx.timeMinutes <= 20 ? 3 : ctx.timeMinutes <= 30 ? 4 : 5;
    if (isQuick) countTarget = Math.min(countTarget, 3);
    let attempts = 0;
    while (mainExercises.length < countTarget && attempts < 8) {
      attempts++;
      const pattern = mainPatterns[attempts % mainPatterns.length] ?? mainPatterns[0];
      const ex = doPick({ pattern, maxDifficulty: ctx.level === 'beginner' ? 3 : undefined });
      if (ex) {
        const se: SelectedExercise = {
          exercise: ex,
          phase: 'main',
          sets: Math.max(levelSets - 1, 2),
          reps: profile.reps,
          restSeconds: profile.rest,
          score: exerciseScore({ exercise: ex, ctx, chosenMuscles }),
        };
        mainExercises.push(se);
        usedSeconds += estimateExerciseSeconds(se);
      }
      if (usedSeconds >= mainBudgetSeconds) break;
    }
    if (profile.includeCardio && ctx.timeMinutes >= 20 && !isQuick) {
      const ex = doPick({ types: ['cardio'], maxDifficulty: ctx.level === 'beginner' ? 3 : undefined });
      if (ex) {
        const se: SelectedExercise = {
          exercise: ex,
          phase: 'main',
          sets: 1,
          reps: '30-60s',
          restSeconds: 15,
          score: exerciseScore({ exercise: ex, ctx, chosenMuscles }),
        };
        mainExercises.push(se);
      }
    }
  }
  result.push(...mainExercises);

  // ---------- FASE: ACCESORIOS ----------
  if (isStrengthHeavy && ctx.timeMinutes >= 30 && !isQuick) {
    for (const muscle of profile.accessoryFocus) {
      const ex = doPick({ types: ['strength'], maxDifficulty: 3 });
      if (ex && ex.primaryMuscles.split(',').includes(muscle)) {
        result.push({
          exercise: ex,
          phase: 'accessory',
          sets: Math.max(levelSets - 1, 2),
          reps: '12-15',
          restSeconds: Math.max(profile.rest - 15, 30),
          score: exerciseScore({ exercise: ex, ctx, chosenMuscles }),
        });
        break;
      }
    }
    const extraAccessory = doPick({ types: ['strength'], maxDifficulty: 3 });
    if (extraAccessory && ctx.timeMinutes >= 45) {
      result.push({
        exercise: extraAccessory,
        phase: 'accessory',
        sets: Math.max(levelSets - 1, 2),
        reps: '12-15',
        restSeconds: Math.max(profile.rest - 15, 30),
        score: exerciseScore({ exercise: extraAccessory, ctx, chosenMuscles }),
      });
    }
  }

  // ---------- FASE: CORE ----------
  if (!isSenior || ctx.goal === 'mobility') {
    const coreEx = doPick({ pattern: 'core', maxDifficulty: isSenior ? 2 : 3 });
    if (coreEx) {
      result.push({
        exercise: coreEx,
        phase: 'core',
        sets: ctx.level === 'beginner' ? 2 : 3,
        reps: '12-15',
        restSeconds: 30,
        score: exerciseScore({ exercise: coreEx, ctx, chosenMuscles }),
      });
    }
  } else if (isSenior) {
    const balEx = doPick({ pattern: 'balance', maxDifficulty: 2 });
    if (balEx) {
      result.push({
        exercise: balEx,
        phase: 'core',
        sets: 2,
        reps: '10-12',
        restSeconds: 30,
        notes: 'Apóyate en una silla si lo necesitas.',
        score: exerciseScore({ exercise: balEx, ctx, chosenMuscles }),
      });
    }
  }

  // ---------- FASE: ENFRIAMIENTO ----------
  const coolCount = isQuick ? 1 : ctx.timeMinutes <= 20 ? 1 : 2;
  for (let i = 0; i < coolCount; i++) {
    const ex = doPick({ types: ['stretch', 'mobility'], maxDifficulty: 2 });
    if (ex) {
      result.push({
        exercise: ex,
        phase: 'cooldown',
        sets: 1,
        reps: '30-45s',
        restSeconds: 0,
        notes: 'Respira profundamente y mantén cada estiramiento sin rebotes.',
        score: 0,
      });
    }
  }

  // ---------- PROGRESIÓN ----------
  const resultWithProgression = await Promise.all(
    result.map(async (se) => {
      if (se.phase === 'main' || se.phase === 'accessory' || se.phase === 'core') {
        const upper = parseRepUpper(se.reps);
        if (upper != null) {
          const note = await loadProgressionHints(ctx.userId, se.exercise.id, upper);
          if (note && !se.notes) se.notes = note;
        }
      }
      return se;
    }),
  );

  // Orden por fase
  resultWithProgression.sort((a, b) => PHASE_ORDER.indexOf(a.phase) - PHASE_ORDER.indexOf(b.phase));

  return {
    name: buildName(goal, ctx.level, ctx.timeMinutes),
    objective: goal,
    level: ctx.level,
    durationMinutes: ctx.timeMinutes,
    mode: ctx.mode,
    confidence: confidence.confidence,
    confidenceLabel: confidence.label,
    confidenceReasons: confidence.reasons,
    warmupNote: isChild
      ? 'Actividad orientada al juego, el movimiento y la coordinación. Sin cargas.'
      : isSenior
        ? 'Bajo impacto: prioriza equilibrio, movilidad y seguridad.'
        : rules.reasons.length
          ? 'Rutina adaptada a tus condiciones declaradas. Detén cualquier ejercicio que cause dolor.'
          : 'Movilidad articular general para preparar el cuerpo.',
    exercises: resultWithProgression,
  };
}
