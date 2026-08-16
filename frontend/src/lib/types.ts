export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt: string;
}

export interface Profile {
  id: string;
  userId: string;
  birthDate?: string;
  age?: number;
  sex?: string;
  heightCm?: number;
  weightKg?: number;
  experienceLevel: string;
  goal?: string;
  place?: string;
  daysPerWeek?: number;
  minutesPerSession?: number;
  lowImpact: boolean;
  units: string;
  notes?: string;
  isOnboarded: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HealthCondition {
  id: string;
  conditionKey: string;
  details?: string;
  warning?: string | null;
}

export interface BodyMeasurement {
  id: string;
  measureKey: string;
  value: number;
  unit: string;
  notes?: string;
  recordedAt: string;
}

export interface WeightRecord {
  id: string;
  weightKg: number;
  notes?: string;
  recordedAt: string;
}

export interface DailyState {
  id: string;
  energy?: number;
  sleep?: number;
  fatigue?: number;
  stress?: number;
  pain?: number;
  mood?: number;
  overall?: number;
  notes?: string;
  date: string;
}

export interface Goal {
  id: string;
  type: string;
  metricKey?: string;
  startValue?: number;
  targetValue?: number;
  targetDate?: string;
  status: 'active' | 'achieved' | 'abandoned';
  createdAt: string;
  label: string;
  progress: { percent: number | null; current: number | null; start: number | null; target: number | null } | null;
}

export interface Exercise {
  id: string;
  slug: string;
  name: string;
  altName?: string;
  description: string;
  primaryMuscles: string;
  secondaryMuscles?: string;
  level: string;
  equipment: string;
  place: string;
  type: string;
  pattern?: string;
  difficulty: number;
  contraindications?: string;
  stressZones?: string;
  instructions: string;
  commonErrors?: string;
  defaultSets?: number;
  defaultReps?: number;
  defaultDurationSec?: number;
  defaultRestSec?: number;
  media?: string;
  variations?: string;
  alternative?: string;
}

export interface PlanExercise {
  id: string;
  order: number;
  phase: string;
  sets?: number;
  reps?: string;
  weightKg?: number;
  restSeconds?: number;
  notes?: string;
  exercise: Exercise;
}

export interface WorkoutPlan {
  id: string;
  name: string;
  objective: string;
  level: string;
  durationMinutes: number;
  mode: string;
  confidence: number;
  isCurrent: boolean;
  createdAt: string;
  exercises: PlanExercise[];
}

export interface GenerateResponse {
  plan: WorkoutPlan;
  meta: {
    confidenceLabel: string;
    confidenceReasons: string[];
    warmupNote?: string;
  };
}

export interface UpdatePlanExercisesInput {
  removedExerciseIds?: string[];
  addedExercises?: {
    exerciseId: string;
    phase?: string;
    sets?: number;
    reps?: string;
    restSeconds?: number;
    notes?: string;
  }[];
}

export interface WorkoutSet {
  id: string;
  setNumber: number;
  repsDone?: number;
  weightKg?: number;
  durationSeconds?: number;
  rpe?: number;
  exercise?: Exercise;
  exerciseId: string;
}

export interface WorkoutFeedback {
  rating?: string;
  hadPain?: boolean;
  painNotes?: string;
  comments?: string;
}

export interface WorkoutSession {
  id: string;
  workoutPlanId?: string;
  startedAt: string;
  completedAt?: string;
  durationSeconds?: number;
  caloriesEstimated?: number;
  difficultyRating?: number;
  painReported?: boolean;
  comments?: string;
  workoutPlan?: { name: string; objective: string };
  sets: WorkoutSet[];
  feedback?: WorkoutFeedback | null;
}

export interface WeightStats {
  currentKg: number;
  initialKg: number;
  changeTotalKg: number;
  changeWeekKg: number | null;
  changeMonthKg: number | null;
  trendKg: number;
  recordsCount: number;
  lastRecordedAt: string;
  dailyFluctuationNote: string;
}

export interface DashboardData {
  profile: Profile | null;
  weight: { current: number | null; initial: number | null; change: number | null };
  bmi: { value: number; category: string } | null;
  workouts: { completed: number; thisWeek: number; streak: number; totalMinutes: number };
  nextWorkout: WorkoutPlan | null;
  goals: (Goal & { percent: number | null; current: number | null })[];
  alerts: { id: string; type: string; message: string; read: boolean; createdAt: string }[];
  unreadAlerts: number;
  latestMeasures: Record<string, { value: number; unit: string }>;
  level: string | null;
  isOnboarded: boolean;
}

export interface CalendarDay {
  events: { id: string; date: string; type: string; title: string; details?: string }[];
  sessions: { id: string; startedAt: string; completedAt?: string; workoutPlan: { name: string } | null }[];
}

export interface Projection {
  projection: { current: number; target: number; remaining: number; estimatedWeeks: number | null; estimatedDate: string | null } | null;
  disclaimer: string;
}

export interface Comparison {
  key: string;
  label: string;
  before: number | null;
  now: number | null;
  change: number | null;
  percent: number | null;
}

export interface TimeSeries {
  metric: string;
  points: { date: string; value: number }[];
  change: { value: number; percent: number } | null;
  label: string;
}

export interface Report {
  period: { from: string; to: string };
  weight: { initial: number | null; current: number | null; change: number | null };
  workouts: { count: number; totalMinutes: number };
  waistChange: number | null;
  disclaimer: string;
}
