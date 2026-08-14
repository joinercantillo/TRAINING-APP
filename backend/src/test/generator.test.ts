import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../lib/prisma';
import { generateWorkout } from '../modules/workouts/generator';
import type { GenerationContext } from '../modules/workouts/generator/types';

const baseCtx = (overrides: Partial<GenerationContext>): GenerationContext => ({
  userId: 'test-user',
  goal: 'general',
  level: 'beginner',
  place: 'home',
  equipment: ['none'],
  timeMinutes: 30,
  lowImpact: false,
  mode: 'full',
  recentExerciseCounts: new Map(),
  age: 30,
  sex: 'male',
  ...overrides,
});

beforeAll(async () => {
  // Asegurar que la BD de tests tenga ejercicios
  const count = await prisma.exercise.count();
  if (count === 0) throw new Error('La BD de tests no tiene ejercicios');
});

describe('Generador de rutinas', () => {
  it('genera una rutina completa con fases de calentamiento, principal y enfriamiento', async () => {
    const workout = await generateWorkout(baseCtx({ goal: 'gain_strength', level: 'advanced', place: 'gym', equipment: ['barbell', 'dumbbells', 'bench', 'rack', 'cable'] }), []);
    const phases = workout.exercises.map((e) => e.phase);
    expect(phases).toContain('warmup');
    expect(phases).toContain('main');
    expect(phases).toContain('cooldown');
    expect(workout.exercises.length).toBeGreaterThanOrEqual(6);
    expect(workout.durationMinutes).toBe(30);
    expect(workout.name.length).toBeGreaterThan(0);
  });

  it('principiante sin equipamiento solo recibe ejercicios a peso corporal', async () => {
    const workout = await generateWorkout(baseCtx({ level: 'beginner', equipment: ['none'], goal: 'lose_fat' }), []);
    for (const se of workout.exercises) {
      expect(['none', 'bodyweight']).toContain(se.exercise.equipment);
    }
  });

  it('prohíbe ejercicios contraindicados para problemas de rodilla', async () => {
    const workout = await generateWorkout(baseCtx({ goal: 'gain_muscle' }), [
      { id: 'x', userId: 'u', conditionKey: 'knee_issues', details: null, createdAt: new Date() },
    ]);
    for (const se of workout.exercises) {
      expect(se.exercise.pattern).not.toBe('squat');
      expect(se.exercise.pattern).not.toBe('lunge');
    }
  });

  it('modo adulto mayor genera solo ejercicios de bajo impacto y dificultad baja', async () => {
    const workout = await generateWorkout(baseCtx({ age: 72, lowImpact: true, goal: 'mobility' }), []);
    for (const se of workout.exercises) {
      expect(se.exercise.difficulty).toBeLessThanOrEqual(2);
    }
  });

  it('modo niño (12 años) genera ejercicios sin carga y de baja dificultad', async () => {
    const workout = await generateWorkout(baseCtx({ age: 12, goal: 'lose_fat' }), []);
    for (const se of workout.exercises) {
      expect(['none', 'bodyweight']).toContain(se.exercise.equipment);
      expect(se.exercise.difficulty).toBeLessThanOrEqual(2);
    }
  });

  it('incluye indicador de confianza y razones', async () => {
    const workout = await generateWorkout(baseCtx({ goal: 'general' }), []);
    expect(workout.confidence).toBeGreaterThanOrEqual(0);
    expect(workout.confidence).toBeLessThanOrEqual(1);
    expect(['Alta', 'Media', 'Baja']).toContain(workout.confidenceLabel);
    expect(workout.confidenceReasons.length).toBeGreaterThan(0);
  });

  it('las fases aparecen en el orden correcto', async () => {
    const workout = await generateWorkout(baseCtx({ goal: 'gain_muscle', level: 'intermediate' }), []);
    const phaseRank = { warmup: 0, main: 1, accessory: 2, core: 3, cooldown: 4 };
    const ranks = workout.exercises.map((e) => phaseRank[e.phase]);
    for (let i = 1; i < ranks.length; i++) {
      expect(ranks[i]).toBeGreaterThanOrEqual(ranks[i - 1]);
    }
  });

  it('gimnasio con equipamiento completo genera ejercicios con carga', async () => {
    const workout = await generateWorkout(
      baseCtx({ goal: 'gain_strength', level: 'advanced', place: 'gym', equipment: ['barbell', 'dumbbells', 'cable', 'machine', 'bench', 'rack', 'leg_press'] }),
      [],
    );
    const hasEquipment = workout.exercises.some((se) => se.exercise.equipment !== 'none');
    expect(hasEquipment).toBe(true);
  });
});
