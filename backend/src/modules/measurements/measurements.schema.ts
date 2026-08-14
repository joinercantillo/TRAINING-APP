import { z } from 'zod';
import { MEASURE_KEYS } from '../../lib/constants';

const measureEnum = z.enum(MEASURE_KEYS as unknown as [string, ...string[]]);

export const measureValueLimits: Record<string, { min: number; max: number; unit: 'length' | 'weight' }> = {
  weight: { min: 15, max: 400, unit: 'weight' },
  height: { min: 60, max: 250, unit: 'length' },
  neck: { min: 15, max: 80, unit: 'length' },
  shoulders: { min: 30, max: 120, unit: 'length' },
  chest: { min: 40, max: 200, unit: 'length' },
  underbust: { min: 35, max: 160, unit: 'length' },
  waist: { min: 30, max: 250, unit: 'length' },
  abdomen: { min: 30, max: 250, unit: 'length' },
  hips: { min: 40, max: 250, unit: 'length' },
  armRight: { min: 10, max: 100, unit: 'length' },
  armLeft: { min: 10, max: 100, unit: 'length' },
  forearmRight: { min: 10, max: 80, unit: 'length' },
  forearmLeft: { min: 10, max: 80, unit: 'length' },
  wristRight: { min: 8, max: 40, unit: 'length' },
  wristLeft: { min: 8, max: 40, unit: 'length' },
  thighRight: { min: 20, max: 150, unit: 'length' },
  thighLeft: { min: 20, max: 150, unit: 'length' },
  calfRight: { min: 10, max: 100, unit: 'length' },
  calfLeft: { min: 10, max: 100, unit: 'length' },
  ankleRight: { min: 8, max: 60, unit: 'length' },
  ankleLeft: { min: 8, max: 60, unit: 'length' },
};

export const createMeasurementSchema = z.object({
  body: z.object({
    measureKey: measureEnum,
    value: z.number().positive('El valor debe ser positivo'),
    unit: z.enum(['cm', 'in', 'kg', 'lb']),
    notes: z.string().max(300).optional(),
    recordedAt: z.coerce.date().optional(),
  }),
});

export const batchMeasurementSchema = z.object({
  body: z.object({
    measurements: z
      .array(
        z.object({
          measureKey: measureEnum,
          value: z.number().positive(),
          unit: z.enum(['cm', 'in', 'kg', 'lb']),
          notes: z.string().max(300).optional(),
        }),
      )
      .min(1, 'Debe incluir al menos una medida'),
  }),
});

export const updateMeasurementSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    value: z.number().positive().optional(),
    unit: z.enum(['cm', 'in', 'kg', 'lb']).optional(),
    notes: z.string().max(300).nullable().optional(),
  }),
});

export const deleteMeasurementSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
});

export const listMeasurementsSchema = z.object({
  query: z.object({
    measureKey: measureEnum.optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  }),
});
