import { Router } from 'express';
import { authenticate, requireUser } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler, ok } from '../../utils/asyncHandler';
import { goalsService } from './goals.service';
import { createGoalSchema, deleteGoalSchema, updateGoalSchema } from './goals.schema';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await goalsService.list(me.id));
  }),
);

router.post(
  '/',
  validate(createGoalSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await goalsService.create(me.id, req.body), 201);
  }),
);

router.put(
  '/:id',
  validate(updateGoalSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await goalsService.update(me.id, req.params.id, req.body));
  }),
);

router.delete(
  '/:id',
  validate(deleteGoalSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await goalsService.remove(me.id, req.params.id));
  }),
);

export default router;
