import type { Exercise } from '@prisma/client';

export type Goal =
  | 'lose_fat'
  | 'gain_muscle'
  | 'gain_strength'
  | 'endurance'
  | 'mobility'
  | 'condition'
  | 'maintain'
  | 'recomp'
  | 'posture'
  | 'general';

export type Level = 'beginner' | 'intermediate' | 'advanced';
export type Phase = 'warmup' | 'main' | 'accessory' | 'core' | 'cooldown';

export interface GenerationContext {
  userId: string;
  goal: Goal;
  level: Level;
  place: 'home' | 'gym';
  equipment: string[];
  timeMinutes: number;
  sex?: string | null;
  age?: number | null;
  lowImpact: boolean;
  mode: 'full' | 'quick' | 'no-idea';
  conditions?: string[];
  recentExerciseCounts: Map<string, number>;
  recentPatternCounts?: Map<string, number>;
  fatigue?: number | null;
  energy?: number | null;
  painToday?: number | null;
  bmi?: number | null;
  measurements?: Record<string, number>;
  asymmetry?: { arms: boolean; legs: boolean };
}

export interface SafetyRules {
  excludedPatterns: Set<string>;
  excludedTypes: Set<string>;
  maxDifficulty: number;
  excludeImpact: boolean;
  excludeEquipment: Set<string>;
  excludedZones: Set<string>;
  reasons: string[];
}

export interface SelectedExercise {
  exercise: Exercise;
  phase: Phase;
  sets: number;
  reps: string;
  restSeconds: number;
  notes?: string;
  score: number;
}

export interface GeneratedWorkout {
  name: string;
  objective: string;
  level: string;
  durationMinutes: number;
  mode: string;
  confidence: number;
  confidenceLabel: 'Alta' | 'Media' | 'Baja';
  confidenceReasons: string[];
  warmupNote?: string;
  exercises: SelectedExercise[];
}

export const LEVEL_WEIGHT: Record<Level, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};

export const GOAL_PROFILES: Record<
  Goal,
  {
    patterns: Record<string, number>;
    sets: number;
    reps: string;
    rest: number;
    includeCardio: boolean;
    accessoryFocus: string[];
  }
> = {
  lose_fat: {
    patterns: { full_body: 1.0, squat: 0.9, hinge: 0.8, push: 0.8, pull: 0.8, core: 0.6, cardio: 1.0 },
    sets: 3,
    reps: '12-15',
    rest: 40,
    includeCardio: true,
    accessoryFocus: [],
  },
  gain_muscle: {
    patterns: { push: 1.0, pull: 1.0, squat: 0.9, hinge: 0.8, core: 0.5 },
    sets: 3,
    reps: '10-12',
    rest: 75,
    includeCardio: false,
    accessoryFocus: ['biceps', 'triceps', 'shoulders', 'calves'],
  },
  gain_strength: {
    patterns: { push: 1.0, pull: 1.0, squat: 1.0, hinge: 1.0, core: 0.4 },
    sets: 4,
    reps: '4-6',
    rest: 150,
    includeCardio: false,
    accessoryFocus: ['forearms', 'core'],
  },
  endurance: {
    patterns: { cardio: 1.0, full_body: 0.8, mobility: 0.4, core: 0.5 },
    sets: 3,
    reps: '15-20',
    rest: 30,
    includeCardio: true,
    accessoryFocus: [],
  },
  mobility: {
    patterns: { mobility: 1.0, core: 0.5 },
    sets: 2,
    reps: '30-45s',
    rest: 20,
    includeCardio: false,
    accessoryFocus: [],
  },
  condition: {
    patterns: { full_body: 1.0, cardio: 0.8, core: 0.5, squat: 0.6 },
    sets: 3,
    reps: '12-15',
    rest: 45,
    includeCardio: true,
    accessoryFocus: [],
  },
  maintain: {
    patterns: { full_body: 1.0, push: 0.6, pull: 0.6, squat: 0.6, hinge: 0.5 },
    sets: 3,
    reps: '10-12',
    rest: 60,
    includeCardio: false,
    accessoryFocus: [],
  },
  recomp: {
    patterns: { push: 0.8, pull: 0.8, squat: 0.8, hinge: 0.7, core: 0.5 },
    sets: 3,
    reps: '10-12',
    rest: 60,
    includeCardio: false,
    accessoryFocus: ['biceps', 'triceps', 'shoulders'],
  },
  posture: {
    patterns: { pull: 1.0, core: 0.8, mobility: 0.6, back: 1.0 },
    sets: 3,
    reps: '10-12',
    rest: 45,
    includeCardio: false,
    accessoryFocus: [],
  },
  general: {
    patterns: { push: 0.6, pull: 0.6, squat: 0.6, hinge: 0.6, core: 0.4, full_body: 0.8 },
    sets: 3,
    reps: '10-12',
    rest: 60,
    includeCardio: false,
    accessoryFocus: [],
  },
};

export const PHASE_ORDER: Phase[] = ['warmup', 'main', 'accessory', 'core', 'cooldown'];
