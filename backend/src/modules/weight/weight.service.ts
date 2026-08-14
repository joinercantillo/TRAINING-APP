import { prisma } from '../../lib/prisma';
import { ApiError } from '../../utils/ApiError';
import { round } from '../../lib/units';

function daysAgo(days: number) {
  return new Date(Date.now() - days * 86400000);
}

export const weightService = {
  async create(userId: string, data: { weightKg: number; notes?: string; recordedAt?: Date }) {
    const record = await prisma.weightRecord.create({
      data: { userId, weightKg: data.weightKg, notes: data.notes, recordedAt: data.recordedAt },
    });
    await prisma.progressRecord.create({
      data: {
        userId,
        metricKey: 'weight',
        value: data.weightKg,
        unit: 'kg',
        recordedAt: data.recordedAt ?? new Date(),
      },
    });
    await prisma.bodyMeasurement.create({
      data: {
        userId,
        measureKey: 'weight',
        value: data.weightKg,
        unit: 'kg',
        notes: data.notes ?? 'Registro diario de peso',
        recordedAt: data.recordedAt,
      },
    });
    return record;
  },

  async list(userId: string, opts: { from?: Date; to?: Date; limit?: number }) {
    const records = await prisma.weightRecord.findMany({
      where: {
        userId,
        ...(opts.from || opts.to
          ? { recordedAt: { ...(opts.from ? { gte: opts.from } : {}), ...(opts.to ? { lte: opts.to } : {}) } }
          : {}),
      },
      orderBy: { recordedAt: 'asc' },
      take: opts.limit,
    });
    return records;
  },

  async update(userId: string, id: string, data: { weightKg?: number; notes?: string | null }) {
    const existing = await prisma.weightRecord.findFirst({ where: { id, userId } });
    if (!existing) throw ApiError.notFound('Registro no encontrado');
    return prisma.weightRecord.update({ where: { id }, data });
  },

  async remove(userId: string, id: string) {
    const existing = await prisma.weightRecord.findFirst({ where: { id, userId } });
    if (!existing) throw ApiError.notFound('Registro no encontrado');
    await prisma.weightRecord.delete({ where: { id } });
    return { success: true };
  },

  async stats(userId: string) {
    const records = await prisma.weightRecord.findMany({
      where: { userId },
      orderBy: { recordedAt: 'asc' },
    });
    if (records.length === 0) return null;

    const current = records[records.length - 1];
    const initial = records[0];
    const oneWeekAgo = daysAgo(7);
    const oneMonthAgo = daysAgo(30);
    const recordsWeek = records.filter((r) => r.recordedAt >= oneWeekAgo);
    const recordsMonth = records.filter((r) => r.recordedAt >= oneMonthAgo);

    const trendWindow = records.slice(-10);
    const trend = trendWindow.length
      ? round(trendWindow.reduce((a, r) => a + r.weightKg, 0) / trendWindow.length, 2)
      : current.weightKg;

    return {
      currentKg: current.weightKg,
      initialKg: initial.weightKg,
      changeTotalKg: round(current.weightKg - initial.weightKg, 1),
      changeWeekKg: recordsWeek.length
        ? round(current.weightKg - recordsWeek[0].weightKg, 1)
        : null,
      changeMonthKg: recordsMonth.length
        ? round(current.weightKg - recordsMonth[0].weightKg, 1)
        : null,
      trendKg: trend,
      recordsCount: records.length,
      lastRecordedAt: current.recordedAt,
      dailyFluctuationNote:
        'Las variaciones diarias pueden deberse a hidratación, digestión o retención. No interpretes un solo día como cambio real de grasa.',
    };
  },
};
