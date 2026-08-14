import { Router } from 'express';
import { authenticate, requireUser } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler, ok } from '../../utils/asyncHandler';
import { prisma } from '../../lib/prisma';
import { bmi, bmiCategory } from '../../lib/units';
import { MEASURE_LABELS, GOAL_LABELS } from '../../lib/constants';
import { z } from 'zod';

const router = Router();
router.use(authenticate);

const periodSchema = z.object({
  query: z.object({
    period: z.enum(['7d', '30d', '3m', '6m', '1y', 'all']).optional(),
    metric: z.string().optional(),
  }),
});

function periodStart(period: string): Date | null {
  const now = new Date();
  switch (period) {
    case '7d':
      return new Date(now.getTime() - 7 * 86400000);
    case '30d':
      return new Date(now.getTime() - 30 * 86400000);
    case '3m':
      return new Date(now.setMonth(now.getMonth() - 3));
    case '6m':
      return new Date(now.setMonth(now.getMonth() - 6));
    case '1y':
      return new Date(now.setFullYear(now.getFullYear() - 1));
    default:
      return null;
  }
}

// Resumen actual: medidas más recientes, peso, IMC
router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const profile = await prisma.profile.findUnique({ where: { userId: me.id } });
    const measurements = await prisma.bodyMeasurement.findMany({ where: { userId: me.id }, orderBy: { recordedAt: 'asc' } });
    const weight = await prisma.weightRecord.findFirst({ where: { userId: me.id }, orderBy: { recordedAt: 'desc' } });

    const latest = new Map<string, { value: number; unit: string; recordedAt: Date }>();
    for (const m of measurements) {
      latest.set(m.measureKey, { value: m.value, unit: m.unit, recordedAt: m.recordedAt });
    }

    const weightKg = weight?.weightKg ?? profile?.weightKg ?? null;
    const heightCm = profile?.heightCm ?? null;
    const bmiValue = weightKg && heightCm ? bmi(weightKg, heightCm) : null;

    ok(res, {
      heightCm,
      weightKg,
      bmi: bmiValue ? { value: bmiValue, category: bmiCategory(bmiValue), informative: true } : null,
      measures: Object.fromEntries(
        Array.from(latest.entries()).map(([k, v]) => [
          k,
          { ...v, label: MEASURE_LABELS[k] ?? k },
        ]),
      ),
    });
  }),
);

// Serie temporal para un gráfico
router.get(
  '/timeseries',
  validate(periodSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const period = (req.query.period as string) ?? 'all';
    const metric = (req.query.metric as string) ?? 'weight';
    const from = periodStart(period);

    const source = metric === 'weight' ? prisma.weightRecord : prisma.progressRecord;
    const data =
      metric === 'weight'
        ? await prisma.weightRecord.findMany({
            where: { userId: me.id, ...(from ? { recordedAt: { gte: from } } : {}) },
            orderBy: { recordedAt: 'asc' },
          })
        : await prisma.progressRecord.findMany({
            where: { userId: me.id, metricKey: metric, ...(from ? { recordedAt: { gte: from } } : {}) },
            orderBy: { recordedAt: 'asc' },
          });

    const points = data.map((d) => ({
      date: d.recordedAt.toISOString(),
      value: metric === 'weight' ? (d as { weightKg: number }).weightKg : (d as { value: number }).value,
    }));

    let change = null;
    if (points.length >= 2) {
      change = {
        value: Math.round((points[points.length - 1].value - points[0].value) * 100) / 100,
        percent: Math.round(((points[points.length - 1].value - points[0].value) / points[0].value) * 1000) / 10,
      };
    }

    ok(res, { metric, points, change, label: MEASURE_LABELS[metric] ?? GOAL_LABELS[metric] ?? metric });
  }),
);

// Comparación antes vs ahora
router.get(
  '/compare',
  validate(periodSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const measurements = await prisma.bodyMeasurement.findMany({ where: { userId: me.id }, orderBy: { recordedAt: 'asc' } });
    const weight = await prisma.weightRecord.findMany({ where: { userId: me.id }, orderBy: { recordedAt: 'asc' } });

    const keys = new Set([...measurements.map((m) => m.measureKey), 'weight']);
    const comparisons: { key: string; label: string; before: number | null; now: number | null; change: number | null; percent: number | null }[] = [];

    for (const key of keys) {
      const series =
        key === 'weight'
          ? weight.map((w) => ({ value: w.weightKg, unit: 'kg', date: w.recordedAt }))
          : measurements
              .filter((m) => m.measureKey === key)
              .map((m) => ({ value: m.value, unit: m.unit, date: m.recordedAt }));

      if (series.length < 2) continue;
      const before = series[0];
      const now = series[series.length - 1];
      const change = Math.round((now.value - before.value) * 100) / 100;
      comparisons.push({
        key,
        label: MEASURE_LABELS[key] ?? key,
        before: before.value,
        now: now.value,
        change,
        percent: Math.round((change / before.value) * 1000) / 10,
      });
    }

    ok(res, { comparisons });
  }),
);

// Proyección (estimación explícita) hacia el objetivo
router.get(
  '/projection',
  validate(periodSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const goal = await prisma.goal.findFirst({ where: { userId: me.id, status: 'active' }, orderBy: { createdAt: 'desc' } });
    const weight = await prisma.weightRecord.findMany({ where: { userId: me.id }, orderBy: { recordedAt: 'asc' } });

    if (!goal || !goal.targetValue || weight.length < 3) {
      ok(res, {
        projection: null,
        disclaimer: 'Se necesitan al menos 3 registros de peso y un objetivo para estimar una proyección.',
      });
      return;
    }

    const recent = weight.slice(-10);
    const start = recent[0].weightKg;
    const end = recent[recent.length - 1].weightKg;
    const days = Math.max(1, (recent[recent.length - 1].recordedAt.getTime() - recent[0].recordedAt.getTime()) / 86400000);
    const ratePerDay = (end - start) / days;
    const current = end;
    const remaining = goal.targetValue - current;

    let weeksToGoal: number | null = null;
    if (Math.abs(ratePerDay) > 0.0005 && (remaining > 0 ? ratePerDay < 0 : ratePerDay > 0)) {
      weeksToGoal = Math.max(1, Math.ceil(remaining / ratePerDay / 7));
    }

    ok(res, {
      projection: {
        current,
        target: goal.targetValue,
        remaining,
        estimatedWeeks: weeksToGoal,
        estimatedDate: weeksToGoal ? new Date(Date.now() + weeksToGoal * 7 * 86400000).toISOString().slice(0, 10) : null,
      },
      disclaimer:
        'Esta es una ESTIMACIÓN basada en tu ritmo actual de cambio de peso. No es un resultado garantizado: la pérdida o ganancia de peso puede variar por hidratación, composición corporal, dieta y otros factores.',
    });
  }),
);

// Reporte mensual
router.get(
  '/report',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const monthAgo = new Date(Date.now() - 30 * 86400000);
    const [weightRecords, sessions, waistRecords] = await Promise.all([
      prisma.weightRecord.findMany({ where: { userId: me.id }, orderBy: { recordedAt: 'asc' } }),
      prisma.workoutSession.findMany({ where: { userId: me.id, completedAt: { gte: monthAgo } } }),
      prisma.bodyMeasurement.findMany({ where: { userId: me.id, measureKey: 'waist' }, orderBy: { recordedAt: 'asc' } }),
    ]);

    const weight = weightRecords.filter((r) => r.recordedAt >= monthAgo);
    const firstWeight = weight[0]?.weightKg ?? weightRecords[0]?.weightKg ?? null;
    const lastWeight = weight[weight.length - 1]?.weightKg ?? weightRecords[weightRecords.length - 1]?.weightKg ?? null;

    const totalMinutes = sessions.reduce((a, s) => a + (s.durationSeconds ?? 0) / 60, 0);
    const waistChange = waistRecords.length >= 2 ? waistRecords[waistRecords.length - 1].value - waistRecords[0].value : null;

    ok(res, {
      period: { from: monthAgo.toISOString().slice(0, 10), to: new Date().toISOString().slice(0, 10) },
      weight: {
        initial: firstWeight,
        current: lastWeight,
        change: firstWeight != null && lastWeight != null ? Math.round((lastWeight - firstWeight) * 10) / 10 : null,
      },
      workouts: { count: sessions.length, totalMinutes: Math.round(totalMinutes) },
      waistChange,
      disclaimer: 'Reporte informativo. El cambio de peso puede deberse a múltiples factores.',
    });
  }),
);

export default router;
