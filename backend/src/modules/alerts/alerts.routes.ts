import { Router } from 'express';
import { authenticate, requireUser } from '../../middleware/auth';
import { asyncHandler, ok } from '../../utils/asyncHandler';
import { prisma } from '../../lib/prisma';

const router = Router();
router.use(authenticate);

// Genera y devuelve alertas inteligentes (informativas, no alarmistas)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const alerts = await generateAlerts(me.id);
    ok(res, alerts);
  }),
);

router.get(
  '/unread',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const unread = await prisma.alert.findMany({ where: { userId: me.id, read: false }, orderBy: { createdAt: 'desc' }, take: 20 });
    ok(res, unread);
  }),
);

router.post(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    await prisma.alert.updateMany({ where: { id: req.params.id, userId: me.id }, data: { read: true } });
    ok(res, { success: true });
  }),
);

router.post(
  '/read-all',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    await prisma.alert.updateMany({ where: { userId: me.id }, data: { read: true } });
    ok(res, { success: true });
  }),
);

async function generateAlerts(userId: string) {
  const created: { id: string; type: string; message: string; read: boolean; createdAt: Date }[] = [];

  const [profile, weightRecords, measurements, weekSessions, todaySession, currentPlan, lastMeasure] = await Promise.all([
    prisma.profile.findUnique({ where: { userId } }),
    prisma.weightRecord.findMany({ where: { userId }, orderBy: { recordedAt: 'asc' } }),
    prisma.bodyMeasurement.findMany({ where: { userId }, orderBy: { recordedAt: 'desc' } }),
    prisma.workoutSession.count({ where: { userId, startedAt: { gte: weekStart() } } }),
    prisma.workoutSession.findFirst({ where: { userId, startedAt: { gte: dayStart() } } }),
    prisma.workoutPlan.findFirst({ where: { userId, isCurrent: true } }),
    prisma.bodyMeasurement.findFirst({ where: { userId }, orderBy: { recordedAt: 'desc' } }),
  ]);

  const todayStr = new Date().toISOString().slice(0, 10);

  const dedupeKeys = new Set<string>();
  const add = (type: string, message: string, key: string) => {
    if (dedupeKeys.has(key)) return;
    dedupeKeys.add(key);
    created.push({ id: key, type, message, read: false, createdAt: new Date() });
  };

  // Variación semanal de peso (evitar alarmismo con fluctuación diaria)
  if (weightRecords.length >= 4) {
    const recent = weightRecords.slice(-4);
    const first = recent[0].weightKg;
    const last = recent[recent.length - 1].weightKg;
    const variation = Math.abs((last - first) / first) * 100;
    if (variation >= 2) {
      add(
        'weight-variation',
        `Tu peso ha variado ${variation.toFixed(1)}% esta semana. Recuerda: los cambios diarios suelen deberse a hidratación y no a grasa corporal.`,
        'weight-variation',
      );
    }
  }

  // Entrenamientos semanales
  if (weekSessions >= 4) {
    add('workouts-week', `¡Buen ritmo! Has completado ${weekSessions} entrenamientos esta semana.`, 'workouts-week');
  } else if (weekSessions === 0 && profile?.isOnboarded) {
    add('workout-ready', 'No has entrenado esta semana. Tu rutina está lista cuando quieras empezar.', 'workout-ready-week');
  }

  // Recordatorio de medidas
  if (lastMeasure) {
    const daysSince = (Date.now() - lastMeasure.recordedAt.getTime()) / 86400000;
    if (daysSince > 10) {
      add(
        'measurements-reminder',
        `Llevas ${Math.round(daysSince)} días sin registrar tus medidas. Registrarlas bajo condiciones similares mejora la comparación.`,
        'measurements-reminder',
      );
    }
  } else if (profile?.isOnboarded) {
    add('measurements-reminder', 'Aún no registras medidas corporales. Empieza para ver tu evolución.', 'measurements-reminder-new');
  }

  // Rutina lista para hoy
  if (currentPlan && !todaySession) {
    add('workout-ready', `Tu entrenamiento de hoy está listo: "${currentPlan.name}".`, `workout-ready-${todayStr}`);
  }

  // Registrar alertas nuevas en BD (evitar duplicados por id determinista)
  const existing = await prisma.alert.findMany({ where: { userId }, take: 200 });
  const existingKeys = new Set(existing.map((a) => a.id));
  const toPersist = created.filter((a) => !existingKeys.has(a.id));
  for (const a of toPersist) {
    await prisma.alert.create({ data: { id: a.id, userId, type: a.type, message: a.message } });
  }

  return created;
}

function dayStart() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function weekStart() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d;
}

export default router;
