import { Router } from 'express';
import { authenticate, requireUser } from '../../middleware/auth';
import { asyncHandler, ok } from '../../utils/asyncHandler';
import { prisma } from '../../lib/prisma';
import { bmi, bmiCategory } from '../../lib/units';
import { GOAL_LABELS } from '../../lib/constants';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const [profile, weightRecords, measurements, goals, sessions, plans, alerts, unreadAlerts, weekSessions] = await Promise.all([
      prisma.profile.findUnique({ where: { userId: me.id } }),
      prisma.weightRecord.findMany({ where: { userId: me.id }, orderBy: { recordedAt: 'asc' } }),
      prisma.bodyMeasurement.findMany({ where: { userId: me.id }, orderBy: { recordedAt: 'asc' } }),
      prisma.goal.findMany({ where: { userId: me.id, status: 'active' }, orderBy: { createdAt: 'desc' } }),
      prisma.workoutSession.findMany({ where: { userId: me.id, completedAt: { not: null } }, orderBy: { startedAt: 'desc' } }),
      prisma.workoutPlan.findFirst({ where: { userId: me.id, isCurrent: true }, include: { exercises: { include: { exercise: true } } } }),
      prisma.alert.findMany({ where: { userId: me.id }, orderBy: { createdAt: 'desc' }, take: 8 }),
      prisma.alert.count({ where: { userId: me.id, read: false } }),
      prisma.workoutSession.count({ where: { userId: me.id, startedAt: { gte: weekStart() } } }),
    ]);

    const currentWeight = weightRecords[weightRecords.length - 1]?.weightKg ?? profile?.weightKg ?? null;
    const initialWeight = weightRecords[0]?.weightKg ?? null;

    // Racha (streak) de días con entrenamientos completados
    let streak = 0;
    const doneDates = new Set(
      sessions
        .filter((s) => s.completedAt)
        .map((s) => s.completedAt!.toISOString().slice(0, 10)),
    );
    const cursor = new Date();
    while (doneDates.has(cursor.toISOString().slice(0, 10))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }

    // Última medida por clave
    const latest = new Map<string, { value: number; unit: string }>();
    for (const m of measurements) if (!latest.has(m.measureKey)) latest.set(m.measureKey, { value: m.value, unit: m.unit });

    const totalMinutesTrained = Math.round(sessions.reduce((a, s) => a + (s.durationSeconds ?? 0) / 60, 0));
    const heightCm = profile?.heightCm ?? null;
    const bmiValue = currentWeight && heightCm ? bmi(currentWeight, heightCm) : null;

    const goalProgress = goals.map((g) => {
      const latestMetric = g.metricKey ?? 'weight';
      const current = g.metricKey ? latest.get(g.metricKey)?.value : currentWeight;
      let percent: number | null = null;
      if (g.startValue != null && g.targetValue != null && current != null) {
        const total = g.targetValue - g.startValue;
        const done = current - g.startValue;
        percent = total === 0 ? (g.targetValue >= current ? 100 : 0) : Math.min(100, Math.max(0, Math.round((done / total) * 100)));
      }
      return { ...g, label: GOAL_LABELS[g.type] ?? g.type, percent, current };
    });

    ok(res, {
      profile,
      weight: {
        current: currentWeight,
        initial: initialWeight,
        change: currentWeight != null && initialWeight != null ? Math.round((currentWeight - initialWeight) * 10) / 10 : null,
      },
      bmi: bmiValue ? { value: bmiValue, category: bmiCategory(bmiValue) } : null,
      workouts: { completed: sessions.length, thisWeek: weekSessions, streak, totalMinutes: totalMinutesTrained },
      nextWorkout: plans ?? null,
      goals: goalProgress,
      alerts,
      unreadAlerts,
      latestMeasures: Object.fromEntries(latest.entries()),
      level: profile?.experienceLevel ?? null,
      isOnboarded: profile?.isOnboarded ?? false,
    });
  }),
);

function weekStart() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d;
}

export default router;
