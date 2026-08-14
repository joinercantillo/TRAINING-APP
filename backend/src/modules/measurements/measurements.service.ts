import { prisma } from '../../lib/prisma';
import { ApiError } from '../../utils/ApiError';
import { measureValueLimits } from './measurements.schema';
import { toCm, toKg } from '../../lib/units';

function toCanonical(value: number, unit: string): number {
  if (unit === 'cm' || unit === 'kg') return value;
  if (unit === 'in') return toCm(value, 'in');
  return toKg(value, 'lb');
}

function validateRange(measureKey: string, value: number, unit: string) {
  const limits = measureValueLimits[measureKey];
  if (!limits) return;
  const canonical = toCanonical(value, unit);
  const [min, max] = limits.unit === 'length' ? [limits.min, limits.max] : [limits.min, limits.max];
  if (canonical < min || canonical > max) {
    throw ApiError.validation(
      `El valor de "${measureKey}" (${value} ${unit}) está fuera del rango plausible (${min}-${max} en la unidad base). Verifica la medida.`,
    );
  }
}

export const measurementsService = {
  async create(userId: string, data: { measureKey: string; value: number; unit: string; notes?: string; recordedAt?: Date }) {
    validateRange(data.measureKey, data.value, data.unit);
    const record = await prisma.bodyMeasurement.create({
      data: {
        userId,
        measureKey: data.measureKey,
        value: data.value,
        unit: data.unit,
        notes: data.notes,
        recordedAt: data.recordedAt,
      },
    });
    // Alimenta el progreso para gráficos canónicos
    const canonical = toCanonical(data.value, data.unit);
    await prisma.progressRecord.create({
      data: {
        userId,
        metricKey: data.measureKey,
        value: canonical,
        unit: data.unit === 'in' || data.unit === 'lb' ? 'in' : 'cm',
        recordedAt: data.recordedAt ?? new Date(),
      },
    });
    if (data.measureKey === 'weight') {
      await prisma.weightRecord.create({
        data: {
          userId,
          weightKg: canonical,
          notes: data.notes,
          recordedAt: data.recordedAt ?? new Date(),
        },
      });
    }
    return record;
  },

  async createBatch(
    userId: string,
    measurements: { measureKey: string; value: number; unit: string; notes?: string }[],
  ) {
    const created = [];
    for (const m of measurements) {
      created.push(await this.create(userId, m));
    }
    return created;
  },

  async list(userId: string, opts: { measureKey?: string; from?: Date; to?: Date }) {
    return prisma.bodyMeasurement.findMany({
      where: {
        userId,
        ...(opts.measureKey ? { measureKey: opts.measureKey } : {}),
        ...(opts.from || opts.to
          ? { recordedAt: { ...(opts.from ? { gte: opts.from } : {}), ...(opts.to ? { lte: opts.to } : {}) } }
          : {}),
      },
      orderBy: { recordedAt: 'asc' },
    });
  },

  async latestByKey(userId: string) {
    const records = await prisma.bodyMeasurement.findMany({
      where: { userId },
      orderBy: [{ measureKey: 'asc' }, { recordedAt: 'desc' }],
    });
    const latest = new Map<string, typeof records[number]>();
    for (const r of records) {
      if (!latest.has(r.measureKey)) latest.set(r.measureKey, r);
    }
    return Array.from(latest.values());
  },

  async history(userId: string, measureKey: string) {
    return prisma.bodyMeasurement.findMany({
      where: { userId, measureKey },
      orderBy: { recordedAt: 'asc' },
    });
  },

  async update(userId: string, id: string, data: { value?: number; unit?: string; notes?: string | null }) {
    const existing = await prisma.bodyMeasurement.findFirst({ where: { id, userId } });
    if (!existing) throw ApiError.notFound('Medida no encontrada');
    const nextValue = data.value ?? existing.value;
    const nextUnit = data.unit ?? existing.unit;
    validateRange(existing.measureKey, nextValue, nextUnit);
    return prisma.bodyMeasurement.update({
      where: { id },
      data: { value: data.value, unit: data.unit, notes: data.notes },
    });
  },

  async remove(userId: string, id: string) {
    const existing = await prisma.bodyMeasurement.findFirst({ where: { id, userId } });
    if (!existing) throw ApiError.notFound('Medida no encontrada');
    await prisma.bodyMeasurement.delete({ where: { id } });
    return { success: true };
  },
};
