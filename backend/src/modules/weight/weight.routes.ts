import { Router } from 'express';
import { authenticate, requireUser } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler, ok } from '../../utils/asyncHandler';
import { weightService } from './weight.service';
import { createWeightSchema, deleteWeightSchema, listWeightSchema, updateWeightSchema } from './weight.schema';

const router = Router();
router.use(authenticate);

router.post(
  '/',
  validate(createWeightSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await weightService.create(me.id, req.body), 201);
  }),
);

router.get(
  '/',
  validate(listWeightSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await weightService.list(me.id, req.query as never));
  }),
);

router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await weightService.stats(me.id));
  }),
);

router.put(
  '/:id',
  validate(updateWeightSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await weightService.update(me.id, req.params.id, req.body));
  }),
);

router.delete(
  '/:id',
  validate(deleteWeightSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await weightService.remove(me.id, req.params.id));
  }),
);

export default router;
