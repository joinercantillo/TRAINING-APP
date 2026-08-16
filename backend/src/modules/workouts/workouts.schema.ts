import { z } from 'zod';
import { GOALS, TIME_OPTIONS, EXPERIENCE_LEVELS } from '../../lib/constants';

export const generateSchema = z.object({
  body: z.object({
    timeMinutes: z
      .number()
      .int()
      .min(10, 'Mínimo 10 minutos')
      .max(120, 'Máximo 120 minutos')
      .optional(),
    mode: z.enum(['full', 'quick', 'no-idea']).optional(),
    goal: z.enum(GOALS.map((g) => g.value) as unknown as [string, ...string[]]).optional(),
    level: z.enum(EXPERIENCE_LEVELS).optional(),
    equipment: z.array(z.string()).max(30).optional(),
  }),
});

export const planIdSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
});

// Personalizar los ejercicios de una rutina: quitar y/o añadir
export const updatePlanExercisesSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    removedExerciseIds: z.array(z.string().min(1)).max(60).optional(),
    addedExercises: z
      .array(
        z.object({
          exerciseId: z.string().min(1),
          phase: z.enum(['warmup', 'main', 'accessory', 'core', 'cooldown']).default('main'),
          sets: z.number().int().min(1).max(10).optional(),
          reps: z.string().min(1).max(20).optional(),
          restSeconds: z.number().int().min(0).max(600).optional(),
          notes: z.string().max(500).optional(),
        }),
      )
      .max(30)
      .optional(),
  }),
});

export const startSessionSchema = z.object({
  body: z.object({
    workoutPlanId: z.string().min(1),
  }),
});

export const completeSessionSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    durationSeconds: z.number().int().min(0).optional(),
    caloriesEstimated: z.number().min(0).optional(),
    difficultyRating: z.number().int().min(1).max(5).optional(),
    painReported: z.boolean().optional(),
    comments: z.string().max(1000).optional(),
    sets: z
      .array(
        z.object({
          exerciseId: z.string().min(1),
          setNumber: z.number().int().min(1),
          repsDone: z.number().int().min(0).optional(),
          weightKg: z.number().min(0).optional(),
          durationSeconds: z.number().int().min(0).optional(),
          rpe: z.number().int().min(1).max(10).optional(),
          workoutPlanExerciseId: z.string().optional(),
        }),
      )
      .optional(),
    feedback: z
      .object({
        rating: z.enum(['too_easy', 'easy', 'adequate', 'hard', 'too_hard']).optional(),
        hadPain: z.boolean().optional(),
        painNotes: z.string().max(500).optional(),
        comments: z.string().max(1000).optional(),
      })
      .optional(),
  }),
});
