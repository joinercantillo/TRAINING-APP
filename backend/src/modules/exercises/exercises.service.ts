import { prisma } from '../../lib/prisma';
import { ApiError } from '../../utils/ApiError';
import { MUSCLE_LABELS, PATTERN_LABELS } from '../../lib/constants';

function hydrate(ex: {
  name: string;
  primaryMuscles: string;
  secondaryMuscles: string | null;
  pattern: string | null;
  instructions: string | null;
}) {
  return {
    ...ex,
    primaryMuscleLabels: ex.primaryMuscles
      .split(',')
      .filter(Boolean)
      .map((m) => MUSCLE_LABELS[m.trim()] ?? m.trim()),
    secondaryMuscleLabels: (ex.secondaryMuscles ?? '')
      .split(',')
      .filter(Boolean)
      .map((m) => MUSCLE_LABELS[m.trim()] ?? m.trim()),
    patternLabel: ex.pattern ? PATTERN_LABELS[ex.pattern] ?? ex.pattern : null,
    instructionSteps: parseInstructions(ex.instructions),
  };
}

function parseInstructions(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map(String);
  } catch {
    /* noop */
  }
  return String(raw)
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

export const exercisesService = {
  async list(opts: { level?: string; muscle?: string; equipment?: string; place?: string; type?: string; q?: string }) {
    const where: Record<string, unknown> = { isActive: true };
    if (opts.level) where.level = opts.level;
    if (opts.muscle) where.primaryMuscles = { contains: opts.muscle };
    if (opts.equipment) where.equipment = opts.equipment;
    if (opts.place && opts.place !== 'any') where.place = { in: [opts.place, 'any'] };
    if (opts.type) where.type = opts.type;
    if (opts.q) {
      where.OR = [
        { name: { contains: opts.q } },
        { description: { contains: opts.q } },
        { primaryMuscles: { contains: opts.q } },
      ];
    }
    const exercises = await prisma.exercise.findMany({ where, orderBy: { name: 'asc' } });
    return exercises.map(hydrate);
  },

  async getById(id: string) {
    const ex = await prisma.exercise.findUnique({ where: { id } });
    if (!ex) throw ApiError.notFound('Ejercicio no encontrado');
    return hydrate(ex);
  },

  async getBySlug(slug: string) {
    const ex = await prisma.exercise.findUnique({ where: { slug } });
    if (!ex) throw ApiError.notFound('Ejercicio no encontrado');
    return hydrate(ex);
  },
};
