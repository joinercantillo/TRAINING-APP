import { prisma } from '../../lib/prisma';
import { ApiError } from '../../utils/ApiError';
import { GOAL_LABELS } from '../../lib/constants';
import { round } from '../../lib/units';

export const goalsService = {
  async list(userId: string) {
    const goals = await prisma.goal.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
    return Promise.all(
      goals.map(async (g) => {
        const progress = await this.computeProgress(userId, g.type, g.metricKey, g.startValue, g.targetValue);
        return { ...g, label: GOAL_LABELS[g.type] ?? g.type, progress };
      }),
    );
  },

  async create(
    userId: string,
    data: {
      type: string;
      metricKey?: string;
      startValue?: number;
      targetValue?: number;
      targetDate?: Date;
    },
  ) {
    return prisma.goal.create({ data: { userId, ...data } });
  },

  async update(userId: string, id: string, data: { targetValue?: number; targetDate?: Date; status?: string }) {
    const existing = await prisma.goal.findFirst({ where: { id, userId } });
    if (!existing) throw ApiError.notFound('Objetivo no encontrado');
    return prisma.goal.update({ where: { id }, data });
  },

  async remove(userId: string, id: string) {
    const existing = await prisma.goal.findFirst({ where: { id, userId } });
    if (!existing) throw ApiError.notFound('Objetivo no encontrado');
    await prisma.goal.delete({ where: { id } });
    return { success: true };
  },

  async computeProgress(
    userId: string,
    type: string,
    metricKey?: string | null,
    startValue?: number | null,
    targetValue?: number | null,
  ): Promise<{ percent: number | null; current: number | null; start: number | null; target: number | null } | null> {
    if (startValue == null || targetValue == null) return null;
    const key = metricKey ?? (type === 'lose_fat' ? 'weight' : type === 'gain_muscle' || type === 'gain_strength' ? 'weight' : 'weight');
    const latest = await prisma.progressRecord.findFirst({
      where: { userId, metricKey: key },
      orderBy: { recordedAt: 'desc' },
    });
    if (!latest) return { percent: 0, current: null, start: startValue, target: targetValue };

    const current = latest.value;
    const totalDelta = targetValue - startValue;
    const doneDelta = current - startValue;
    const percent = totalDelta === 0 ? (targetValue >= current ? 100 : 0) : Math.min(100, Math.max(0, round((doneDelta / totalDelta) * 100, 0)));
    return { percent, current, start: startValue, target: targetValue };
  },
};
