import { Router } from 'express';
import { authenticate, requireUser } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler, ok } from '../../utils/asyncHandler';
import { workoutsService, sessionsService } from './workouts.service';
import { completeSessionSchema, generateSchema, planIdSchema, startSessionSchema, updatePlanExercisesSchema } from './workouts.schema';

const router = Router();
router.use(authenticate);

// Generar rutina personalizada
router.post(
  '/generate',
  validate(generateSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await workoutsService.generate(me.id, req.body), 201);
  }),
);

// Lista de rutinas
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await workoutsService.list(me.id));
  }),
);

// Rutina actual
router.get(
  '/current',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const plan = await workoutsService.getById(me.id, (await getCurrentId(me.id)) ?? 'none');
    ok(res, plan);
  }),
);

// Detalle de rutina
router.get(
  '/:id',
  validate(planIdSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await workoutsService.getById(me.id, req.params.id));
  }),
);

// Marcar como rutina actual
router.put(
  '/:id/current',
  validate(planIdSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await workoutsService.setCurrent(me.id, req.params.id));
  }),
);

// Personalizar ejercicios de la rutina (quitar / añadir)
router.patch(
  '/:id',
  validate(updatePlanExercisesSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await workoutsService.updatePlanExercises(me.id, req.params.id, req.body));
  }),
);

// Eliminar rutina
router.delete(
  '/:id',
  validate(planIdSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await workoutsService.remove(me.id, req.params.id));
  }),
);

// Iniciar sesión de entrenamiento
router.post(
  '/:id/start',
  validate(startSessionSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await sessionsService.start(me.id, req.params.id), 201);
  }),
);

// Historial de entrenamientos
router.get(
  '/history/all',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await sessionsService.history(me.id, { limit: Number(req.query.limit ?? 100) }));
  }),
);

router.get(
  '/history/:id',
  validate(planIdSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await sessionsService.getSession(me.id, req.params.id));
  }),
);

// Completar sesión
router.put(
  '/session/:id/complete',
  validate(completeSessionSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await sessionsService.complete(me.id, req.params.id, req.body));
  }),
);

router.delete(
  '/session/:id',
  validate(planIdSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await sessionsService.remove(me.id, req.params.id));
  }),
);

async function getCurrentId(userId: string): Promise<string | null> {
  const { prisma } = await import('../../lib/prisma');
  const plan = await prisma.workoutPlan.findFirst({
    where: { userId, isCurrent: true },
    orderBy: { createdAt: 'desc' },
    select: { id: true },
  });
  return plan?.id ?? null;
}

export default router;
