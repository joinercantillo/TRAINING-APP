import { z } from 'zod';

export const listExercisesSchema = z.object({
  query: z.object({
    level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    muscle: z.string().optional(),
    equipment: z.string().optional(),
    place: z.enum(['home', 'gym', 'any']).optional(),
    type: z.string().optional(),
    q: z.string().max(100).optional(),
  }),
});

export const getExerciseSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
});
