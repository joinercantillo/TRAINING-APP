import { z } from 'zod';

export const createWeightSchema = z.object({
  body: z.object({
    weightKg: z.number().min(15, 'Peso mínimo 15 kg').max(400, 'Peso máximo 400 kg'),
    notes: z.string().max(300).optional(),
    recordedAt: z.coerce.date().optional(),
  }),
});

export const updateWeightSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    weightKg: z.number().min(15).max(400).optional(),
    notes: z.string().max(300).nullable().optional(),
  }),
});

export const listWeightSchema = z.object({
  query: z.object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    limit: z.coerce.number().int().min(1).max(1000).optional(),
  }),
});

export const deleteWeightSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
});
