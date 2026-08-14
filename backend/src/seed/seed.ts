import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { seedEquipment } from './equipment';
import { seedExercises } from './exercises';

async function createDemoUser(data: {
  email: string;
  name: string;
  password: string;
  profile: {
    birthDate: string;
    age: number;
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
  };
  equipment: string[];
  conditions: string[];
  weights?: { daysAgo: number; kg: number }[];
  measurements?: { key: string; value: number; daysAgo: number }[];
  sessions?: number;
}) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    console.log(`Demo ${data.name}: ya existe.`);
    return;
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash,
      preferences: {
        create: [
          { key: 'notifications', value: 'true' },
          { key: 'sound', value: 'true' },
          { key: 'vibration', value: 'true' },
        ],
      },
    },
  });

  await prisma.profile.create({
    data: {
      userId: user.id,
      birthDate: new Date(data.profile.birthDate),
      age: data.profile.age,
      sex: data.profile.sex,
      heightCm: data.profile.heightCm,
      weightKg: data.profile.weightKg,
      experienceLevel: data.profile.experienceLevel,
      goal: data.profile.goal,
      place: data.profile.place,
      daysPerWeek: data.profile.daysPerWeek,
      minutesPerSession: data.profile.minutesPerSession,
      lowImpact: data.profile.lowImpact,
      units: data.profile.units,
      isOnboarded: true,
    },
  });

  const equipment = await prisma.equipment.findMany({ where: { code: { in: data.equipment } } });
  await prisma.userEquipment.createMany({
    data: equipment.map((e) => ({ userId: user.id, equipmentId: e.id })),
  });

  for (const c of data.conditions) {
    await prisma.healthCondition.create({ data: { userId: user.id, conditionKey: c, details: 'Registrada en demo' } });
  }

  // Peso y medidas con historial
  const now = Date.now();
  for (const w of data.weights ?? []) {
    const at = new Date(now - w.daysAgo * 86400000);
    await prisma.weightRecord.create({ data: { userId: user.id, weightKg: w.kg, recordedAt: at } });
    await prisma.progressRecord.create({ data: { userId: user.id, metricKey: 'weight', value: w.kg, unit: 'kg', recordedAt: at } });
  }
  await prisma.weightRecord.create({ data: { userId: user.id, weightKg: data.profile.weightKg, notes: 'Registro inicial' } });

  const baseMeasures: Record<string, number> = {
    height: data.profile.heightCm,
    neck: 0,
    shoulders: 0,
    chest: 0,
    waist: 0,
    hips: 0,
  };
  if (data.profile.sex === 'male') {
    baseMeasures.neck = 38;
    baseMeasures.shoulders = 118;
    baseMeasures.chest = 100;
    baseMeasures.waist = 88;
    baseMeasures.hips = 98;
  } else {
    baseMeasures.neck = 33;
    baseMeasures.shoulders = 98;
    baseMeasures.chest = 92;
    baseMeasures.waist = 74;
    baseMeasures.hips = 98;
  }

  for (const [key, value] of Object.entries(baseMeasures)) {
    if (value <= 0) continue;
    const at = new Date(now - 30 * 86400000);
    await prisma.bodyMeasurement.create({ data: { userId: user.id, measureKey: key, value, unit: 'cm', recordedAt: at } });
    await prisma.progressRecord.create({ data: { userId: user.id, metricKey: key, value, unit: 'cm', recordedAt: at } });
  }
  await prisma.bodyMeasurement.create({ data: { userId: user.id, measureKey: 'weight', value: data.profile.weightKg, unit: 'kg' } });

  for (const m of data.measurements ?? []) {
    const at = new Date(now - m.daysAgo * 86400000);
    await prisma.bodyMeasurement.create({ data: { userId: user.id, measureKey: m.key, value: m.value, unit: 'cm', recordedAt: at } });
    await prisma.progressRecord.create({ data: { userId: user.id, metricKey: m.key, value: m.value, unit: 'cm', recordedAt: at } });
  }

  // Algunas sesiones de ejemplo
  const exercises = await prisma.exercise.findMany({ take: 12 });
  if (exercises.length > 0) {
    for (let i = 0; i < (data.sessions ?? 2); i++) {
      const at = new Date(now - i * 3 * 86400000);
      const session = await prisma.workoutSession.create({
        data: {
          userId: user.id,
          startedAt: at,
          completedAt: new Date(at.getTime() + 35 * 60000),
          durationSeconds: 35 * 60,
          difficultyRating: 3,
        },
      });
      for (let j = 0; j < 6; j++) {
        const ex = exercises[(i + j) % exercises.length];
        await prisma.workoutSet.create({
          data: {
            userId: user.id,
            workoutSessionId: session.id,
            exerciseId: ex.id,
            setNumber: 1,
            repsDone: 10,
            rpe: 6,
          },
        });
      }
    }
  }

  console.log(`Demo ${data.name}: creado (${data.email} / ${data.password}).`);
}

export async function seed() {
  await seedEquipment();
  await seedExercises();

  await createDemoUser({
    email: 'demo.principiante@fitbody.app',
    name: 'Carlos Demo',
    password: 'demo12345',
    profile: {
      birthDate: '2001-04-15',
      age: 25,
      sex: 'male',
      heightCm: 175,
      weightKg: 84,
      experienceLevel: 'beginner',
      goal: 'lose_fat',
      place: 'home',
      daysPerWeek: 3,
      minutesPerSession: 30,
      lowImpact: false,
      units: 'metric',
    },
    equipment: ['none', 'dumbbells', 'bands'],
    conditions: [],
    weights: [
      { daysAgo: 28, kg: 86.2 },
      { daysAgo: 21, kg: 85.6 },
      { daysAgo: 14, kg: 85.1 },
      { daysAgo: 7, kg: 84.6 },
    ],
    sessions: 3,
  });

  await createDemoUser({
    email: 'demo.intermedio@fitbody.app',
    name: 'Laura Demo',
    password: 'demo12345',
    profile: {
      birthDate: '1995-08-02',
      age: 30,
      sex: 'female',
      heightCm: 168,
      weightKg: 63,
      experienceLevel: 'intermediate',
      goal: 'gain_muscle',
      place: 'gym',
      daysPerWeek: 4,
      minutesPerSession: 60,
      lowImpact: false,
      units: 'metric',
    },
    equipment: ['dumbbells', 'barbell', 'cable', 'machine', 'bench', 'rack'],
    conditions: [],
    weights: [
      { daysAgo: 28, kg: 62.2 },
      { daysAgo: 21, kg: 62.5 },
      { daysAgo: 14, kg: 62.8 },
      { daysAgo: 7, kg: 63.0 },
    ],
    sessions: 5,
  });

  await createDemoUser({
    email: 'demo.avanzado@fitbody.app',
    name: 'Marta Demo',
    password: 'demo12345',
    profile: {
      birthDate: '1998-01-20',
      age: 28,
      sex: 'female',
      heightCm: 172,
      weightKg: 60,
      experienceLevel: 'advanced',
      goal: 'recomp',
      place: 'gym',
      daysPerWeek: 5,
      minutesPerSession: 75,
      lowImpact: false,
      units: 'metric',
    },
    equipment: ['dumbbells', 'barbell', 'cable', 'machine', 'bench', 'rack', 'leg_press'],
    conditions: [],
    sessions: 6,
  });

  await createDemoUser({
    email: 'demo.adulto.mayor@fitbody.app',
    name: 'Rosa Demo',
    password: 'demo12345',
    profile: {
      birthDate: '1956-06-10',
      age: 70,
      sex: 'female',
      heightCm: 160,
      weightKg: 68,
      experienceLevel: 'beginner',
      goal: 'mobility',
      place: 'home',
      daysPerWeek: 3,
      minutesPerSession: 30,
      lowImpact: true,
      units: 'metric',
    },
    equipment: ['none', 'bands'],
    conditions: ['joint_issues'],
    weights: [
      { daysAgo: 28, kg: 69 },
      { daysAgo: 14, kg: 68.4 },
    ],
    sessions: 2,
  });

  await createDemoUser({
    email: 'demo.mujer@fitbody.app',
    name: 'Elena Demo',
    password: 'demo12345',
    profile: {
      birthDate: '1991-03-30',
      age: 35,
      sex: 'female',
      heightCm: 162,
      weightKg: 70,
      experienceLevel: 'beginner',
      goal: 'lose_fat',
      place: 'home',
      daysPerWeek: 3,
      minutesPerSession: 45,
      lowImpact: false,
      units: 'metric',
    },
    equipment: ['none', 'dumbbells', 'bands', 'kettlebell'],
    conditions: [],
    weights: [
      { daysAgo: 28, kg: 72 },
      { daysAgo: 21, kg: 71.3 },
      { daysAgo: 14, kg: 70.8 },
      { daysAgo: 7, kg: 70.2 },
    ],
    sessions: 4,
  });

  console.log('\nSeed completado.');
}

if (require.main === module) {
  seed()
    .then(() => prisma.$disconnect())
    .catch(async (err) => {
      console.error(err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
