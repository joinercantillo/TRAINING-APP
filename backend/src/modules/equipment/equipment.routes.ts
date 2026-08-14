import { Router } from 'express';
import { authenticate, requireUser } from '../../middleware/auth';
import { asyncHandler, ok } from '../../utils/asyncHandler';
import { prisma } from '../../lib/prisma';
import { GYM_EQUIPMENT, HOME_EQUIPMENT } from '../../lib/constants';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const equipment = await prisma.equipment.findMany({ orderBy: [{ category: 'asc' }, { name: 'asc' }] });
    ok(res, equipment);
  }),
);

router.get(
  '/options',
  asyncHandler(async (_req, res) => {
    ok(res, { home: HOME_EQUIPMENT, gym: GYM_EQUIPMENT });
  }),
);

router.get(
  '/mine',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const userEquip = await prisma.userEquipment.findMany({
      where: { userId: me.id },
      include: { equipment: true },
    });
    ok(res, userEquip.map((e) => e.equipment.code));
  }),
);

router.put(
  '/mine',
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const codes = Array.isArray(req.body.equipment) ? req.body.equipment : [];
    const equipment = await prisma.equipment.findMany({ where: { code: { in: codes } } });
    await prisma.userEquipment.deleteMany({ where: { userId: me.id } });
    await prisma.userEquipment.createMany({
      data: equipment.map((e) => ({ userId: me.id, equipmentId: e.id })),
    });
    ok(res, { success: true, equipment: equipment.map((e) => e.code) });
  }),
);

export default router;
