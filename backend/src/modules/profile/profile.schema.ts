import { z } from 'zod';
import { EXPERIENCE_LEVELS, GOALS, TIME_OPTIONS, DAYS_OPTIONS } from '../../lib/constants';

const goaltime = () => {
  const ids = GOALS.map((g) => g.value) as unknown as [string, ...string[]];
  return z.enum(ids);
};

export const profileSchema = z.object({
  body: z
    .object({
      birthDate: z.coerce.date().refine((d) => !Number.isNaN(d.getTime()), 'Fecha inválida'),
      age: z.number().int().min(3, 'Edad mínima 3 años').max(120, 'Edad máxima 120 años').optional(),
      sex: z.enum(['male', 'female', 'other']),
      heightCm: z.number().min(60, 'Altura mínima 60 cm').max(250, 'Altura máxima 250 cm'),
      weightKg: z.number().min(15, 'Peso mínimo 15 kg').max(400, 'Peso máximo 400 kg'),
      experienceLevel: z.enum(EXPERIENCE_LEVELS),
      goal: goaltime(),
      place: z.enum(['home', 'gym']),
      daysPerWeek: z.number().int().min(1).max(7),
      minutesPerSession: z.number().int().min(5).max(240),
      lowImpact: z.boolean().default(false),
      units: z.enum(['metric', 'imperial']).default('metric'),
      notes: z.string().max(500).optional(),
      isOnboarded: z.boolean().optional(),
    })
    .refine((d) => {
      if (d.birthDate) {
        const age = Math.floor((Date.now() - d.birthDate.getTime()) / (365.25 * 24 * 3600 * 1000));
        return age >= 3 && age <= 120;
      }
      return true;
    }, 'La fecha de nacimiento no es coherente con una edad válida'),
});

export const profilePatchSchema = profileSchema.partial();

export const onboardSchema = z.object({
  body: z.object({
    birthDate: z.coerce.date().refine((d) => !Number.isNaN(d.getTime()), 'Fecha inválida'),
    age: z.number().int().min(3).max(120).optional(),
    sex: z.enum(['male', 'female', 'other']),
    heightCm: z.number().min(60).max(250),
    weightKg: z.number().min(15).max(400),
    experienceLevel: z.enum(EXPERIENCE_LEVELS),
    goal: goaltime(),
    place: z.enum(['home', 'gym']),
    daysPerWeek: z.number().int().min(1).max(7),
    minutesPerSession: z.number().int().min(5).max(240),
    lowImpact: z.boolean().default(false),
    units: z.enum(['metric', 'imperial']).default('metric'),
    equipment: z.array(z.string()).min(0),
    conditions: z
      .array(
        z.object({
          conditionKey: z.string().min(1),
          details: z.string().max(500).optional(),
        }),
      )
      .min(0),
    notes: z.string().max(500).optional(),
  }),
});

export { TIME_OPTIONS, DAYS_OPTIONS };
