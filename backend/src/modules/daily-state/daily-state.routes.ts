import { Router } from 'express';
import { authenticate, requireUser } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler, ok } from '../../utils/asyncHandler';
import { dailyStateService } from './daily-state.service';
import { dailyStateSchema } from './daily-state.schema';

const router = Router();
router.use(authenticate);

router.post(
  '/',
  validate(dailyStateSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await dailyStateService.record(me.id, req.body), 201);
  }),
);

router.get(
  '/today',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await dailyStateService.today(me.id));
  }),
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const limit = Number(req.query.limit ?? 30);
    ok(res, await dailyStateService.recent(me.id, limit));
  }),
);

export default router;
