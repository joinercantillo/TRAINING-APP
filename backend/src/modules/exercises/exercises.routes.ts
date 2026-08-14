import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler, ok } from '../../utils/asyncHandler';
import { exercisesService } from './exercises.service';
import { getExerciseSchema, listExercisesSchema } from './exercises.schema';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  validate(listExercisesSchema),
  asyncHandler(async (req, res) => {
    ok(res, await exercisesService.list(req.query as never));
  }),
);

router.get(
  '/:id',
  validate(getExerciseSchema),
  asyncHandler(async (req, res) => {
    ok(res, await exercisesService.getById(req.params.id));
  }),
);

export default router;
