import { Router } from 'express';
import { authenticate, requireUser } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler, ok } from '../../utils/asyncHandler';
import { prisma } from '../../lib/prisma';
import { CONDITION_WARNINGS } from '../../lib/constants';
import { ApiError } from '../../utils/ApiError';
import { createConditionsSchema, deleteConditionSchema } from './health.schema';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const conditions = await prisma.healthCondition.findMany({ where: { userId: me.id } });
    ok(res, conditions.map((c) => ({ ...c, warning: CONDITION_WARNINGS[c.conditionKey] ?? null })));
  }),
);

router.post(
  '/',
  validate(createConditionsSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const warnings: { condition: string; warning: string }[] = [];
    for (const c of req.body.conditions) {
      await prisma.healthCondition.create({
        data: { userId: me.id, conditionKey: c.conditionKey, details: c.details },
      });
      if (CONDITION_WARNINGS[c.conditionKey]) {
        warnings.push({ condition: c.conditionKey, warning: CONDITION_WARNINGS[c.conditionKey] });
      }
    }
    ok(res, { success: true, warnings }, 201);
  }),
);

router.delete(
  '/:id',
  validate(deleteConditionSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const existing = await prisma.healthCondition.findFirst({ where: { id: req.params.id, userId: me.id } });
    if (!existing) throw ApiError.notFound('Condición no encontrada');
    await prisma.healthCondition.delete({ where: { id: req.params.id } });
    ok(res, { success: true });
  }),
);

export default router;
