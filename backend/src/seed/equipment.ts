import { prisma } from '../lib/prisma';
import { HOME_EQUIPMENT, GYM_EQUIPMENT } from '../lib/constants';

export async function seedEquipment() {
  const all = [...HOME_EQUIPMENT, ...GYM_EQUIPMENT];
  const unique = new Map<string, (typeof all)[number]>();
  for (const e of all) {
    if (!unique.has(e.code)) unique.set(e.code, e);
  }
  for (const e of unique.values()) {
    await prisma.equipment.upsert({
      where: { code: e.code },
      update: { name: e.name, category: e.category },
      create: { code: e.code, name: e.name, category: e.category },
    });
  }
  console.log(`Equipamiento: ${unique.size} opciones listas.`);
}
