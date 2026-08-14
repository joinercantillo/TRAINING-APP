import { Router } from 'express';
import { authenticate, requireUser } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler, ok } from '../../utils/asyncHandler';
import { prisma } from '../../lib/prisma';
import { ApiError } from '../../utils/ApiError';
import { z } from 'zod';

const router = Router();
router.use(authenticate);

const monthSchema = z.object({
  query: z.object({
    month: z.coerce.date().optional(),
  }),
});

const eventSchema = z.object({
  body: z.object({
    date: z.coerce.date(),
    type: z.enum(['workout', 'rest', 'weight', 'measurements', 'goal']),
    title: z.string().min(1).max(120),
    details: z.string().max(500).optional(),
  }),
});

const idSchema = z.object({ params: z.object({ id: z.string().min(1) }) });

router.get(
  '/',
  validate(monthSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const base = (req.query.month as unknown as Date) ?? new Date();
    const start = new Date(base.getFullYear(), base.getMonth(), 1);
    const end = new Date(base.getFullYear(), base.getMonth() + 1, 1);
    const events = await prisma.calendarEvent.findMany({
      where: { userId: me.id, date: { gte: start, lt: end } },
      orderBy: { date: 'asc' },
    });
    // Incluir entrenamientos registrados del mes
    const sessions = await prisma.workoutSession.findMany({
      where: { userId: me.id, startedAt: { gte: start, lt: end } },
      select: { id: true, startedAt: true, completedAt: true, workoutPlan: { select: { name: true } } },
    });
    ok(res, { events, sessions });
  }),
);

router.post(
  '/',
  validate(eventSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await prisma.calendarEvent.create({ data: { userId: me.id, ...req.body } }), 201);
  }),
);

// Generar planificación semanal según días disponibles
router.post(
  '/weekly-plan',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const profile = await prisma.profile.findUnique({ where: { userId: me.id } });
    const daysPerWeek = Number(req.body.daysPerWeek ?? profile?.daysPerWeek ?? 3);
    const target = Math.min(Math.max(daysPerWeek, 1), 7);

    // Días intercalados para distribución
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const created = [];
    let placed = 0;
    let offset = 0;
    while (placed < target && offset < 14) {
      const day = new Date(start);
      day.setDate(day.getDate() + offset);
      if (day.getDay() === 0 || day.getDay() === 6) {
        offset++;
        continue;
      }
      created.push(
        await prisma.calendarEvent.create({
          data: {
            userId: me.id,
            date: day,
            type: 'workout',
            title: `Entrenamiento · Día ${placed + 1}`,
            details: 'Sesión planificada. Ajusta la duración según tu disponibilidad.',
          },
        }),
      );
      placed++;
      offset += 2;
    }
    ok(res, { success: true, created: created.length, schedule: created.map((e) => e.date.toISOString().slice(0, 10)) }, 201);
  }),
);

router.delete(
  '/:id',
  validate(idSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const existing = await prisma.calendarEvent.findFirst({ where: { id: req.params.id, userId: me.id } });
    if (!existing) throw ApiError.notFound('Evento no encontrado');
    await prisma.calendarEvent.delete({ where: { id: req.params.id } });
    ok(res, { success: true });
  }),
);

export default router;
