import { Router } from 'express';
import { authenticate, requireUser } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler, ok } from '../../utils/asyncHandler';
import { measurementsService } from './measurements.service';
import {
  batchMeasurementSchema,
  createMeasurementSchema,
  deleteMeasurementSchema,
  listMeasurementsSchema,
  updateMeasurementSchema,
} from './measurements.schema';

const router = Router();
router.use(authenticate);

router.post(
  '/',
  validate(createMeasurementSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await measurementsService.create(me.id, req.body), 201);
  }),
);

router.post(
  '/batch',
  validate(batchMeasurementSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await measurementsService.createBatch(me.id, req.body.measurements), 201);
  }),
);

router.get(
  '/',
  validate(listMeasurementsSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await measurementsService.list(me.id, req.query as never));
  }),
);

router.get(
  '/latest',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await measurementsService.latestByKey(me.id));
  }),
);

router.get(
  '/history/:measureKey',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await measurementsService.history(me.id, req.params.measureKey));
  }),
);

router.put(
  '/:id',
  validate(updateMeasurementSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await measurementsService.update(me.id, req.params.id, req.body));
  }),
);

router.delete(
  '/:id',
  validate(deleteMeasurementSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await measurementsService.remove(me.id, req.params.id));
  }),
);

export default router;
