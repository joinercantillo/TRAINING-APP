import { Router } from 'express';
import { authenticate, requireUser } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler, ok } from '../../utils/asyncHandler';
import { onboardSchema, profilePatchSchema, profileSchema } from './profile.schema';
import { profileService } from './profile.service';
import { HEALTH_CONDITIONS, MEASURE_GUIDES, MEASURE_LABELS } from '../../lib/constants';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await profileService.getByUser(me.id));
  }),
);

router.put(
  '/',
  validate(profileSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const profile = await profileService.upsert(me.id, { ...req.body, isOnboarded: true });
    ok(res, profile);
  }),
);

router.patch(
  '/',
  validate(profilePatchSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const profile = await profileService.upsert(me.id, req.body);
    ok(res, profile);
  }),
);

// Onboarding de 8 pasos en un solo endpoint transaccional
router.post(
  '/onboard',
  validate(onboardSchema),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const result = await profileService.onboard(me.id, req.body);
    ok(res, result, 201);
  }),
);

router.get(
  '/full',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    ok(res, await profileService.getFullProfile(me.id));
  }),
);

router.get(
  '/meta',
  asyncHandler(async (_req, res) => {
    ok(res, {
      healthConditions: HEALTH_CONDITIONS,
      measures: Object.entries(MEASURE_LABELS).map(([key, label]) => ({
        key,
        label,
        guide: MEASURE_GUIDES[key] ?? null,
      })),
    });
  }),
);

export default router;
