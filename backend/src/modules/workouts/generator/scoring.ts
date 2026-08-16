import type { Exercise } from '@prisma/client';
import { LEVEL_WEIGHT, type GenerationContext, GOAL_PROFILES } from './types';

export interface ScoreInput {
  exercise: Exercise;
  ctx: GenerationContext;
  chosenMuscles: Map<string, number>;
}

// Peso de cada componente del score
const W = { goal: 0.3, experience: 0.2, equipment: 0.15, balance: 0.15, novelty: 0.1, fit: 0.1 };

function patternOf(ex: Exercise): string {
  return ex.pattern ?? '';
}

function isUnilateralExercise(ex: Exercise): boolean {
  const haystack = `${ex.name} ${ex.altName ?? ''} ${ex.variations ?? ''}`.toLowerCase();
  const markers = ['single-leg', 'one-arm', 'single arm', 'una pierna', 'un brazo', 'split squat', 'bulgarian', 'zancada', 'lunge', 'step-up', 'step ups', 'kicks', 'patada', 'skater', 'pistol', 'curtsy', 'renegade', 'pallof', 'suitcase', 'maletín', 'unilateral', 'cross-over', 'sit-to-stand'];
  return markers.some((m) => haystack.includes(m));
}

function measuredArmPreference(ctx: GenerationContext): boolean {
  const m = ctx.measurements;
  if (!m) return false;
  return (m.armRight ?? 0) > 0 || (m.armLeft ?? 0) > 0;
}

function measuredLegPreference(ctx: GenerationContext): boolean {
  const m = ctx.measurements;
  if (!m) return false;
  return (m.thighRight ?? 0) > 0 || (m.thighLeft ?? 0) > 0;
}

function goalMatchScore(ex: Exercise, ctx: GenerationContext): number {
  const profile = GOAL_PROFILES[ctx.goal];
  const pattern = patternOf(ex);
  let score = 0;

  // Coincidencia por patrón de movimiento
  if (pattern && profile.patterns[pattern] != null) {
    score = Math.max(score, profile.patterns[pattern]);
  }

  // Coincidencia por grupo muscular objetivo
  const muscles = ex.primaryMuscles.split(',').map((m) => m.trim());
  for (const m of muscles) {
    if (profile.patterns[m]) score = Math.max(score, profile.patterns[m] * 0.9);
  }

  // Para pérdida de grasa, favorecer multiarticulares y full body
  if (ctx.goal === 'lose_fat' && (pattern === 'full_body' || muscles.includes('full_body'))) {
    score = Math.max(score, 0.95);
  }

  // Para fuerza, favorecer patrones compuestos
  if (ctx.goal === 'gain_strength' && ['push', 'pull', 'squat', 'hinge'].includes(pattern)) {
    score = Math.max(score, 1.0);
  }

  // Para movilidad, favorecer mobility/stretch/balance
  if (ctx.goal === 'mobility' && ['mobility', 'balance'].includes(pattern)) {
    score = Math.max(score, 1.0);
  }

  // Modo "no sé qué hacer": priorizar los patrones menos entrenados recientemente
  if (ctx.mode === 'no-idea' && pattern) {
    const count = ctx.recentPatternCounts?.get(pattern) ?? 0;
    const noveltyPattern = Math.max(0.45, 1 - count * 0.18);
    score = Math.max(score, noveltyPattern);
  }

  return score;
}

function experienceMatchScore(ex: Exercise, ctx: GenerationContext): number {
  const userLv = LEVEL_WEIGHT[ctx.level];
  const exLv = LEVEL_WEIGHT[ex.level as keyof typeof LEVEL_WEIGHT] ?? 2;
  const diff = exLv - userLv;
  if (diff <= 0) return 1; // más fácil o igual al nivel
  if (diff === 1) return 0.6; // un nivel por encima (progresión)
  return 0.2; // demasiado avanzado
}

function equipmentMatchScore(ex: Exercise, ctx: GenerationContext): number {
  const eq = ex.equipment;
  if (!eq || eq === 'none' || eq === 'bodyweight') return 1.0;
  if (ctx.equipment.includes(eq)) return 1.0;
  return 0.1;
}

function balanceScore(ex: Exercise, ctx: GenerationContext, chosenMuscles: Map<string, number>): number {
  const muscles = [...ex.primaryMuscles.split(',').map((m) => m.trim()), ...(ex.secondaryMuscles ?? '').split(',').map((m) => m.trim())].filter(Boolean);
  if (muscles.length === 0) return 0.6;
  let maxUsage = 0;
  for (const m of muscles) maxUsage = Math.max(maxUsage, chosenMuscles.get(m) ?? 0);
  // Penaliza músculos ya muy trabajados
  const balancePenalty = Math.min(1, maxUsage / 3);
  return 1 - balancePenalty * 0.6;
}

function noveltyScore(ex: Exercise, ctx: GenerationContext): number {
  const count = ctx.recentExerciseCounts.get(ex.id) ?? 0;
  if (count === 0) return 1;
  return Math.max(0.1, 1 - count * 0.4);
}

function fitnessFitScore(ex: Exercise, ctx: GenerationContext): number {
  // Ajuste por estado diario: si hay fatiga o dolor, penalizar ejercicios de alta exigencia
  let fit = 1;
  const fatigue = ctx.fatigue ?? 0;
  if (fatigue >= 7) {
    if (ex.difficulty >= 4) fit *= 0.5;
    else if (ex.difficulty >= 3) fit *= 0.8;
  }
  if ((ctx.painToday ?? 0) >= 4) {
    if (ex.difficulty >= 3) fit *= 0.4;
  }

  // Ajuste por composición corporal (IMC): evita sobrecargar articulaciones con sobrepeso
  const bmi = ctx.bmi;
  if (bmi != null) {
    if (bmi >= 30) {
      if (ex.difficulty >= 3) fit *= 0.5;
      if (ex.type === 'cardio') fit *= 0.7; // preferir cardio de bajo impacto
    } else if (bmi >= 27) {
      if (ex.difficulty >= 4) fit *= 0.5;
    }
  }
  return fit;
}

function asymmetryBonus(ex: Exercise, ctx: GenerationContext): number {
  // Si hay asimetría medida, favorecer trabajo unilateral en brazos o piernas
  const asym = ctx.asymmetry;
  if (!asym) return 0;
  if (!isUnilateralExercise(ex)) return 0;
  const armTarget = ex.primaryMuscles.split(',').some((m) => ['biceps', 'triceps', 'forearms'].includes(m.trim()));
  const legTarget = ex.primaryMuscles.split(',').some((m) => ['quads', 'hamstrings', 'glutes', 'calves'].includes(m.trim()));
  if (asym.arms && armTarget) return 0.12;
  if (asym.legs && legTarget) return 0.12;
  return 0;
}

function measurementTargetScore(ex: Exercise, ctx: GenerationContext): number {
  // Si el usuario registró medidas de brazos y busca hipertrofia, favorecer accesorios de brazos
  if (['gain_muscle', 'recomp'].includes(ctx.goal) && measuredArmPreference(ctx)) {
    const arm = ex.primaryMuscles.split(',').some((m) => ['biceps', 'triceps'].includes(m.trim()));
    if (arm) return 0.1;
  }
  if (['gain_muscle', 'gain_strength'].includes(ctx.goal) && measuredLegPreference(ctx)) {
    const leg = ex.primaryMuscles.split(',').some((m) => ['quads', 'hamstrings', 'glutes'].includes(m.trim()));
    if (leg) return 0.06;
  }
  return 0;
}

export function exerciseScore(input: ScoreInput): number {
  const { exercise, ctx, chosenMuscles } = input;
  const goal = goalMatchScore(exercise, ctx);
  const experience = experienceMatchScore(exercise, ctx);
  const equipment = equipmentMatchScore(exercise, ctx);
  const balance = balanceScore(exercise, ctx, chosenMuscles);
  const novelty = noveltyScore(exercise, ctx);
  const fit = fitnessFitScore(exercise, ctx);

  let total =
    goal * W.goal + experience * W.experience + equipment * W.equipment + balance * W.balance + novelty * W.novelty + fit * W.fit;

  // Personalización por medidas corporales
  total += measurementTargetScore(exercise, ctx);
  total += asymmetryBonus(exercise, ctx);

  // Ajustes de contexto específicos por edad
  if (ctx.age != null && ctx.age < 15) {
    // Menores: preferir sin carga y de baja dificultad
    if (equipment < 1 && exercise.difficulty > 2) return total * 0.3;
    if (exercise.difficulty > 3) return total * 0.4;
  }
  if (ctx.age != null && ctx.age >= 65) {
    if (exercise.difficulty > 3) return total * 0.4;
  }

  return Math.round(total * 1000) / 1000;
}
