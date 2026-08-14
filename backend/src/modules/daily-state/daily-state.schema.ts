import { z } from 'zod';

export const dailyStateSchema = z.object({
  body: z.object({
    energy: z.number().int().min(1).max(10).optional(),
    sleep: z.number().int().min(1).max(10).optional(),
    fatigue: z.number().int().min(1).max(10).optional(),
    stress: z.number().int().min(1).max(10).optional(),
    pain: z.number().int().min(1).max(10).optional(),
    mood: z.number().int().min(1).max(10).optional(),
    overall: z.number().int().min(1).max(10).optional(),
    notes: z.string().max(500).optional(),
  }),
});
