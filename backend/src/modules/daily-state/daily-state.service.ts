import { prisma } from '../../lib/prisma';

export const dailyStateService = {
  async record(userId: string, data: Record<string, unknown>) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const existing = await prisma.dailyState.findFirst({
      where: { userId, date: { gte: todayStart } },
      orderBy: { date: 'desc' },
    });
    if (existing) {
      return prisma.dailyState.update({ where: { id: existing.id }, data });
    }
    return prisma.dailyState.create({ data: { userId, ...data } });
  },

  async recent(userId: string, limit = 30) {
    return prisma.dailyState.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      take: limit,
    });
  },

  async today(userId: string) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return prisma.dailyState.findFirst({
      where: { userId, date: { gte: todayStart } },
      orderBy: { date: 'desc' },
    });
  },
};
