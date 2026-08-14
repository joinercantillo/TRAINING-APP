import { Router } from 'express';
import { authenticate, requireUser } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { prisma } from '../../lib/prisma';

const router = Router();
router.use(authenticate);

function toCsv(headers: string[], rows: (string | number | null)[][]): string {
  const escape = (v: string | number | null) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
}

router.get(
  '/:resource',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const resource = req.params.resource as string;
    const format = String(req.query.format ?? 'json');

    if (!['measurements', 'weight', 'workouts', 'full'].includes(resource)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Recurso no disponible para exportar' } });
    }

    const [measurements, weight, sessions] = await Promise.all([
      prisma.bodyMeasurement.findMany({ where: { userId: me.id }, orderBy: { recordedAt: 'asc' } }),
      prisma.weightRecord.findMany({ where: { userId: me.id }, orderBy: { recordedAt: 'asc' } }),
      prisma.workoutSession.findMany({
        where: { userId: me.id, completedAt: { not: null } },
        orderBy: { startedAt: 'asc' },
        include: { sets: true, workoutPlan: { select: { name: true } } },
      }),
    ]);

    const payload: Record<string, unknown> = { exportedAt: new Date().toISOString() };
    if (resource === 'measurements' || resource === 'full') payload.measurements = measurements;
    if (resource === 'weight' || resource === 'full') payload.weight = weight;
    if (resource === 'workouts' || resource === 'full') {
      payload.workouts = sessions.map((s) => ({
        id: s.id,
        startedAt: s.startedAt,
        completedAt: s.completedAt,
        durationSeconds: s.durationSeconds,
        caloriesEstimated: s.caloriesEstimated,
        difficultyRating: s.difficultyRating,
        painReported: s.painReported,
        planName: s.workoutPlan?.name ?? null,
        sets: s.sets,
      }));
    }

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="fitbody-${resource}-${Date.now()}.json"`);
      return res.send(JSON.stringify(payload, null, 2));
    }

    if (format === 'csv') {
      let csv = '';
      if (resource === 'measurements' || resource === 'full') {
        csv += toCsv(['measureKey', 'value', 'unit', 'notes', 'recordedAt'], measurements.map((m) => [m.measureKey, m.value, m.unit, m.notes, m.recordedAt.toISOString()]));
      }
      if (resource === 'weight' || resource === 'full') {
        if (csv) csv += '\n';
        csv += toCsv(['weightKg', 'notes', 'recordedAt'], weight.map((w) => [w.weightKg, w.notes, w.recordedAt.toISOString()]));
      }
      if (resource === 'workouts') {
        csv = toCsv(
          ['id', 'startedAt', 'durationSeconds', 'caloriesEstimated', 'difficultyRating', 'painReported', 'planName'],
          sessions.map((s) => [
            s.id,
            s.startedAt.toISOString(),
            s.durationSeconds ?? '',
            s.caloriesEstimated ?? '',
            s.difficultyRating ?? '',
            s.painReported ? 'si' : 'no',
            s.workoutPlan?.name ?? '',
          ]),
        );
      }
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="fitbody-${resource}-${Date.now()}.csv"`);
      return res.send(csv);
    }

    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Formato no soportado (json o csv)' } });
  }),
);

export default router;
