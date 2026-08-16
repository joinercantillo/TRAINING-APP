import { prisma } from '../../lib/prisma';
import { ApiError } from '../../utils/ApiError';
import { GOAL_PROFILES, type Goal, type Level } from './generator/types';
import { generateWorkout } from './generator';
import { TIME_OPTIONS, HOME_EQUIPMENT, GYM_EQUIPMENT } from '../../lib/constants';

export interface GenerateRequest {
  timeMinutes?: number;
  mode?: 'full' | 'quick' | 'no-idea';
  goal?: Goal;
  level?: Level;
  equipment?: string[];
}

const KNOWN_EQUIPMENT = new Set<string>([...HOME_EQUIPMENT, ...GYM_EQUIPMENT].map((e) => e.code));

export const workoutsService = {
  async buildContext(userId: string, req: GenerateRequest) {
    const profile = await prisma.profile.findUnique({ where: { userId } });
    if (!profile) throw ApiError.badRequest('Completa tu perfil antes de generar una rutina');

    const [userEquip, conditions, recentSessions, today, rawMeasurements] = await Promise.all([
      prisma.userEquipment.findMany({ where: { userId }, include: { equipment: true } }),
      prisma.healthCondition.findMany({ where: { userId } }),
      prisma.workoutSession.findMany({
        where: { userId },
        orderBy: { startedAt: 'desc' },
        take: 10,
        include: {
          sets: { select: { exerciseId: true } },
        },
      }),
      prisma.dailyState.findFirst({
        where: { userId, date: { gte: startOfToday() } },
        orderBy: { date: 'desc' },
      }),
      prisma.bodyMeasurement.findMany({
        where: { userId },
        orderBy: { recordedAt: 'desc' },
        select: { measureKey: true, value: true },
      }),
    ]);

    const recentExerciseCounts = new Map<string, number>();
    for (const s of recentSessions) {
      for (const set of s.sets) {
        recentExerciseCounts.set(set.exerciseId, (recentExerciseCounts.get(set.exerciseId) ?? 0) + 1);
      }
    }

    const equipment = req.equipment !== undefined
      ? req.equipment.filter((c) => KNOWN_EQUIPMENT.has(c))
      : userEquip.map((e) => e.equipment.code);
    const conditionKeys = conditions.map((c) => c.conditionKey);

    // MODO no-idea: priorizar patrones menos entrenados
    let goal: Goal = (req.goal ?? profile.goal ?? 'general') as Goal;
    let recentPatternCounts: Map<string, number> | undefined;
    if (req.mode === 'no-idea') {
      goal = 'general';
      recentPatternCounts = await countPatternsLastDays(userId, 7);
    }

    const timeMinutes = Math.min(
      Math.max(req.timeMinutes ?? profile.minutesPerSession ?? 45, 10),
      Math.max(...TIME_OPTIONS),
    );

    // Medidas corporales más recientes por clave
    const measurements: Record<string, number> = {};
    for (const m of rawMeasurements) {
      if (measurements[m.measureKey] == null) measurements[m.measureKey] = m.value;
    }

    // IMC a partir del peso más reciente y la altura del perfil
    let bmi: number | null = null;
    const latestWeight = measurements.weight ?? profile.weightKg;
    if (latestWeight && profile.heightCm) {
      const heightM = profile.heightCm / 100;
      bmi = latestWeight / (heightM * heightM);
    }

    // Asimetría medida (diferencias > umbral) entre lado derecho e izquierdo
    const asymmetry = { arms: false, legs: false };
    const armDiff = Math.abs((measurements.armRight ?? 0) - (measurements.armLeft ?? 0));
    const thighDiff = Math.abs((measurements.thighRight ?? 0) - (measurements.thighLeft ?? 0));
    if (armDiff > 1.5) asymmetry.arms = true;
    if (thighDiff > 2) asymmetry.legs = true;

    return {
      ctx: {
        userId,
        goal,
        level: (req.level ?? profile.experienceLevel ?? 'beginner') as Level,
        place: (profile.place ?? 'home') as 'home' | 'gym',
        equipment,
        timeMinutes,
        sex: profile.sex ?? null,
        age: profile.age ?? null,
        lowImpact: profile.lowImpact ?? false,
        mode: req.mode ?? 'full',
        conditions: conditionKeys,
        recentExerciseCounts,
        recentPatternCounts,
        fatigue: today?.fatigue ?? null,
        energy: today?.energy ?? null,
        painToday: today?.pain ?? null,
        bmi: bmi != null ? Math.round(bmi * 10) / 10 : null,
        measurements,
        asymmetry: asymmetry.arms || asymmetry.legs ? asymmetry : undefined,
      } as never,
      profile,
    };
  },

  async generate(userId: string, req: GenerateRequest) {
    const { ctx } = await this.buildContext(userId, req);
    const conditions = await prisma.healthCondition.findMany({ where: { userId } });
    const workout = await generateWorkout(ctx as never, conditions);

    // Marcar plan anterior como no actual
    await prisma.workoutPlan.updateMany({ where: { userId }, data: { isCurrent: false } });

    const plan = await prisma.workoutPlan.create({
      data: {
        userId,
        name: workout.name,
        objective: workout.objective,
        level: workout.level,
        durationMinutes: workout.durationMinutes,
        mode: workout.mode,
        confidence: workout.confidence,
        isCurrent: true,
        exercises: {
          create: workout.exercises.map((e, i) => ({
            exerciseId: e.exercise.id,
            order: i + 1,
            phase: e.phase,
            sets: e.sets,
            reps: e.reps,
            restSeconds: e.restSeconds,
            notes: e.notes,
          })),
        },
      },
      include: { exercises: { include: { exercise: true }, orderBy: { order: 'asc' } } },
    });

    return { plan, meta: { confidenceLabel: workout.confidenceLabel, confidenceReasons: workout.confidenceReasons, warmupNote: workout.warmupNote } };
  },

  async list(userId: string) {
    return prisma.workoutPlan.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { exercises: { include: { exercise: true }, orderBy: { order: 'asc' } }, sessions: { take: 1 } },
      take: 30,
    });
  },

  async getById(userId: string, id: string) {
    const plan = await prisma.workoutPlan.findFirst({
      where: { id, userId },
      include: { exercises: { include: { exercise: true }, orderBy: { order: 'asc' } } },
    });
    if (!plan) throw ApiError.notFound('Rutina no encontrada');
    return plan;
  },

  async setCurrent(userId: string, id: string) {
    const plan = await prisma.workoutPlan.findFirst({ where: { id, userId } });
    if (!plan) throw ApiError.notFound('Rutina no encontrada');
    await prisma.workoutPlan.updateMany({ where: { userId }, data: { isCurrent: false } });
    return prisma.workoutPlan.update({ where: { id }, data: { isCurrent: true } });
  },

  async remove(userId: string, id: string) {
    const plan = await prisma.workoutPlan.findFirst({ where: { id, userId } });
    if (!plan) throw ApiError.notFound('Rutina no encontrada');
    await prisma.workoutPlan.delete({ where: { id } });
    return { success: true };
  },

  async updatePlanExercises(
    userId: string,
    id: string,
    input: {
      removedExerciseIds?: string[];
      addedExercises?: {
        exerciseId: string;
        phase: string;
        sets?: number;
        reps?: string;
        restSeconds?: number;
        notes?: string;
      }[];
    },
  ) {
    const plan = await prisma.workoutPlan.findFirst({
      where: { id, userId },
      include: { exercises: { orderBy: { order: 'asc' } } },
    });
    if (!plan) throw ApiError.notFound('Rutina no encontrada');

    const { removedExerciseIds = [], addedExercises = [] } = input;
    const removed = new Set(removedExerciseIds);
    if (removed.size > 0) {
      await prisma.workoutPlanExercise.deleteMany({
        where: { id: { in: [...removed] }, workoutPlanId: id },
      });
    }

    if (addedExercises.length > 0) {
      const exerciseIds = [...new Set(addedExercises.map((a) => a.exerciseId))];
      const exercises = await prisma.exercise.findMany({ where: { id: { in: exerciseIds }, isActive: true } });
      const byId = new Map(exercises.map((e) => [e.id, e]));
      for (const a of addedExercises) {
        const ex = byId.get(a.exerciseId);
        if (!ex) throw ApiError.badRequest('Uno de los ejercicios añadidos no existe');
      }
      const remaining = await prisma.workoutPlanExercise.count({ where: { workoutPlanId: id } });
      for (let i = 0; i < addedExercises.length; i++) {
        const a = addedExercises[i];
        const ex = byId.get(a.exerciseId)!;
        await prisma.workoutPlanExercise.create({
          data: {
            workoutPlanId: id,
            exerciseId: a.exerciseId,
            order: remaining + i + 1,
            phase: a.phase,
            sets: a.sets ?? ex.defaultSets ?? 3,
            reps: a.reps ?? `${ex.defaultReps ?? 10}${ex.defaultDurationSec ? 's' : ''}`,
            restSeconds: a.restSeconds ?? ex.defaultRestSec ?? 60,
            notes: a.notes ?? null,
          },
        });
      }
    }

    // Renumerar el orden de forma contigua
    const after = await prisma.workoutPlanExercise.findMany({ where: { workoutPlanId: id }, orderBy: { order: 'asc' } });
    for (let i = 0; i < after.length; i++) {
      if (after[i].order !== i + 1) {
        await prisma.workoutPlanExercise.update({ where: { id: after[i].id }, data: { order: i + 1 } });
      }
    }

    return prisma.workoutPlan.findFirst({
      where: { id, userId },
      include: { exercises: { include: { exercise: true }, orderBy: { order: 'asc' } } },
    });
  },
};

export interface CompleteSessionInput {
  durationSeconds?: number;
  caloriesEstimated?: number;
  difficultyRating?: number;
  painReported?: boolean;
  comments?: string;
  sets?: {
    exerciseId: string;
    setNumber: number;
    repsDone?: number;
    weightKg?: number;
    durationSeconds?: number;
    rpe?: number;
    workoutPlanExerciseId?: string;
  }[];
  feedback?: {
    rating?: string;
    hadPain?: boolean;
    painNotes?: string;
    comments?: string;
  };
}

export const sessionsService = {
  async start(userId: string, workoutPlanId: string) {
    const plan = await prisma.workoutPlan.findFirst({ where: { id: workoutPlanId, userId } });
    if (!plan) throw ApiError.notFound('Rutina no encontrada');
    return prisma.workoutSession.create({
      data: { userId, workoutPlanId, startedAt: new Date() },
      include: { workoutPlan: { include: { exercises: { include: { exercise: true }, orderBy: { order: 'asc' } } } } },
    });
  },

  async complete(userId: string, sessionId: string, input: CompleteSessionInput) {
    const session = await prisma.workoutSession.findFirst({ where: { id: sessionId, userId } });
    if (!session) throw ApiError.notFound('Sesión no encontrada');

    const updated = await prisma.workoutSession.update({
      where: { id: sessionId },
      data: {
        completedAt: new Date(),
        durationSeconds: input.durationSeconds,
        caloriesEstimated: input.caloriesEstimated,
        difficultyRating: input.difficultyRating,
        painReported: input.painReported,
        comments: input.comments,
      },
    });

    if (input.sets && input.sets.length > 0) {
      await prisma.workoutSet.createMany({
        data: input.sets.map((s) => ({
          workoutSessionId: sessionId,
          workoutPlanExerciseId: s.workoutPlanExerciseId,
          exerciseId: s.exerciseId,
          setNumber: s.setNumber,
          repsDone: s.repsDone,
          weightKg: s.weightKg,
          durationSeconds: s.durationSeconds,
          rpe: s.rpe,
          userId,
        })),
      });
    }

    if (input.feedback) {
      const feedbackData = {
        rating: input.feedback.rating ?? 'adequate',
        hadPain: input.feedback.hadPain ?? false,
        painNotes: input.feedback.painNotes ?? null,
        comments: input.feedback.comments ?? null,
      };
      await prisma.workoutFeedback.upsert({
        where: { workoutSessionId: sessionId },
        create: { workoutSessionId: sessionId, userId, ...feedbackData },
        update: { ...feedbackData },
      });
    }

    // Crear evento de calendario para la sesión completada
    await prisma.calendarEvent.upsert({
      where: { id: `s-${sessionId}` },
      create: { id: `s-${sessionId}`, userId, date: new Date(), type: 'workout', title: 'Entrenamiento completado' },
      update: {},
    });

    return updated;
  },

  async history(userId: string, opts: { from?: Date; to?: Date; limit?: number }) {
    return prisma.workoutSession.findMany({
      where: {
        userId,
        ...(opts.from || opts.to
          ? { startedAt: { ...(opts.from ? { gte: opts.from } : {}), ...(opts.to ? { lte: opts.to } : {}) } }
          : {}),
      },
      orderBy: { startedAt: 'desc' },
      take: opts.limit ?? 100,
      include: {
        sets: true,
        feedback: true,
        workoutPlan: { select: { name: true, objective: true } },
      },
    });
  },

  async getSession(userId: string, sessionId: string) {
    const session = await prisma.workoutSession.findFirst({
      where: { id: sessionId, userId },
      include: {
        sets: { include: { exercise: true } },
        feedback: true,
        workoutPlan: { include: { exercises: { include: { exercise: true } } } },
      },
    });
    if (!session) throw ApiError.notFound('Sesión no encontrada');
    return session;
  },

  async remove(userId: string, sessionId: string) {
    const session = await prisma.workoutSession.findFirst({ where: { id: sessionId, userId } });
    if (!session) throw ApiError.notFound('Sesión no encontrada');
    await prisma.workoutSession.delete({ where: { id: sessionId } });
    return { success: true };
  },
};

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

async function countPatternsLastDays(userId: string, days: number) {
  const since = new Date(Date.now() - days * 86400000);
  const sessions = await prisma.workoutSession.findMany({
    where: { userId, startedAt: { gte: since } },
    include: { sets: { include: { exercise: { select: { pattern: true } } } } },
  });
  const counts = new Map<string, number>();
  for (const s of sessions) {
    for (const set of s.sets) {
      if (set.exercise.pattern) counts.set(set.exercise.pattern, (counts.get(set.exercise.pattern) ?? 0) + 1);
    }
  }
  return counts;
}
