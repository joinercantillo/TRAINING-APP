import { prisma } from '../../lib/prisma';
import { ApiError } from '../../utils/ApiError';
import { HEALTH_CONDITIONS, CONDITION_WARNINGS } from '../../lib/constants';
import type { Prisma } from '@prisma/client';

type ProfileData = {
  birthDate?: Date;
  age?: number;
  sex?: string;
  heightCm?: number;
  weightKg?: number;
  experienceLevel?: string;
  goal?: string;
  place?: string;
  daysPerWeek?: number;
  minutesPerSession?: number;
  lowImpact?: boolean;
  units?: string;
  notes?: string;
  isOnboarded?: boolean;
};

export const profileService = {
  async getByUser(userId: string) {
    return prisma.profile.findUnique({ where: { userId } });
  },

  async upsert(userId: string, data: ProfileData) {
    const exists = await prisma.profile.findUnique({ where: { userId } });
    if (exists) {
      return prisma.profile.update({ where: { userId }, data });
    }
    return prisma.profile.create({ data: { userId, ...data } });
  },

  async onboard(
    userId: string,
    data: {
      birthDate: Date;
      age?: number;
      sex: string;
      heightCm: number;
      weightKg: number;
      experienceLevel: string;
      goal: string;
      place: string;
      daysPerWeek: number;
      minutesPerSession: number;
      lowImpact: boolean;
      units: string;
      equipment: string[];
      conditions: { conditionKey: string; details?: string }[];
      notes?: string;
    },
  ) {
    // Creamos/actualizamos perfil completo
    const profile = await prisma.profile.upsert({
      where: { userId },
      create: {
        userId,
        birthDate: data.birthDate,
        age: data.age ?? computedAge(data.birthDate),
        sex: data.sex,
        heightCm: data.heightCm,
        weightKg: data.weightKg,
        experienceLevel: data.experienceLevel,
        goal: data.goal,
        place: data.place,
        daysPerWeek: data.daysPerWeek,
        minutesPerSession: data.minutesPerSession,
        lowImpact: data.lowImpact,
        units: data.units,
        notes: data.notes,
        isOnboarded: true,
      },
      update: {
        birthDate: data.birthDate,
        age: data.age ?? computedAge(data.birthDate),
        sex: data.sex,
        heightCm: data.heightCm,
        weightKg: data.weightKg,
        experienceLevel: data.experienceLevel,
        goal: data.goal,
        place: data.place,
        daysPerWeek: data.daysPerWeek,
        minutesPerSession: data.minutesPerSession,
        lowImpact: data.lowImpact,
        units: data.units,
        notes: data.notes,
        isOnboarded: true,
      },
    });

    // Registro inicial de medidas: altura y peso como medida y registro de peso
    await prisma.bodyMeasurement.createMany({
      data: [
        {
          userId,
          measureKey: 'height',
          value: data.heightCm,
          unit: 'cm',
          notes: 'Registro inicial',
        },
        {
          userId,
          measureKey: 'weight',
          value: data.weightKg,
          unit: 'kg',
          notes: 'Registro inicial',
        },
      ],
    });
    await prisma.weightRecord.create({
      data: {
        userId,
        weightKg: data.weightKg,
        notes: 'Registro inicial',
      },
    });
    await prisma.progressRecord.create({
      data: { userId, metricKey: 'weight', value: data.weightKg, unit: 'kg' },
    });

    // Equipamiento del usuario
    await prisma.userEquipment.deleteMany({ where: { userId } });
    if (data.equipment.length > 0) {
      const equipment = await prisma.equipment.findMany({
        where: { code: { in: data.equipment } },
        select: { id: true },
      });
      await prisma.userEquipment.createMany({
        data: equipment.map((e) => ({ userId, equipmentId: e.id })),
      });
    }

    // Condiciones de salud
    await prisma.healthCondition.deleteMany({ where: { userId } });
    if (data.conditions.length > 0) {
      await prisma.healthCondition.createMany({
        data: data.conditions.map((c) => ({
          userId,
          conditionKey: c.conditionKey,
          details: c.details,
        })),
      });
    }

    const warnings = data.conditions
      .filter((c) => CONDITION_WARNINGS[c.conditionKey])
      .map((c) => ({ condition: c.conditionKey, warning: CONDITION_WARNINGS[c.conditionKey] }));

    return { profile, warnings };
  },

  async getFullProfile(userId: string) {
    const profile = await prisma.profile.findUnique({ where: { userId } });
    const equipment = await prisma.userEquipment.findMany({
      where: { userId },
      include: { equipment: true },
    });
    const conditions = await prisma.healthCondition.findMany({ where: { userId } });
    const [weight, measurements] = await Promise.all([
      prisma.weightRecord.findFirst({ where: { userId }, orderBy: { recordedAt: 'desc' } }),
      prisma.bodyMeasurement.findMany({ where: { userId }, orderBy: { recordedAt: 'asc' } }),
    ]);
    return { profile, equipment: equipment.map((e) => e.equipment.code), conditions, weight, measurements };
  },

  async delete(userId: string) {
    const deleted = await prisma.profile.deleteMany({ where: { userId } });
    if (deleted.count === 0) throw ApiError.notFound('Perfil no encontrado');
    return { success: true };
  },
};

function computedAge(birthDate: Date): number {
  const now = new Date();
  let age = now.getFullYear() - birthDate.getFullYear();
  const m = now.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birthDate.getDate())) age--;
  return Math.max(3, age);
}

export type OnboardInput = Prisma.ProfileUpdateInput;
