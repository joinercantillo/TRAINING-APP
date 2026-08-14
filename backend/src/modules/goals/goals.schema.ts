import { z } from 'zod';
import { GOALS } from '../../lib/constants';

const goalEnum = z.enum(GOALS.map((g) => g.value) as unknown as [string, ...string[]]);

export const createGoalSchema = z.object({
  body: z.object({
    type: goalEnum,
    metricKey: z.string().optional(),
    startValue: z.number().positive().optional(),
    targetValue: z.number().positive().optional(),
    targetDate: z.coerce.date().optional(),
  }),
});

export const updateGoalSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    targetValue: z.number().positive().optional(),
    targetDate: z.coerce.date().optional(),
    status: z.enum(['active', 'achieved', 'abandoned']).optional(),
  }),
});

export const deleteGoalSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
});
