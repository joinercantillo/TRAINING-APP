import { z } from 'zod';

export const createConditionsSchema = z.object({
  body: z.object({
    conditions: z
      .array(
        z.object({
          conditionKey: z.string().min(1),
          details: z.string().max(500).optional(),
        }),
      )
      .max(30),
  }),
});

export const deleteConditionSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
});
