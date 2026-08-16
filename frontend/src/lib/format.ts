export function cmToIn(cm?: number): number | null {
  return cm == null ? null : cm / 2.54;
}

export function kgToLb(kg?: number): number | null {
  return kg == null ? null : kg * 2.20462;
}

export function fmtCm(cm: number, imperial = false): string {
  if (cm == null) return '—';
  return imperial ? `${round(cmToIn(cm)!, 1)} in` : `${round(cm, 0)} cm`;
}

export function fmtKg(kg: number, imperial = false): string {
  if (kg == null) return '—';
  return imperial ? `${round(kgToLb(kg)!, 1)} lb` : `${round(kg, 1)} kg`;
}

export function round(n: number, digits = 0): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function fmtDateTime(iso: string): string {
  return new Date(iso).toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function fmtDuration(seconds?: number): string {
  if (!seconds) return '—';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function fmtTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function initials(name?: string): string {
  if (!name) return '?';
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export const GOALS: { value: string; label: string }[] = [
  { value: 'lose_fat', label: 'Perder grasa' },
  { value: 'gain_muscle', label: 'Ganar masa muscular' },
  { value: 'gain_strength', label: 'Ganar fuerza' },
  { value: 'endurance', label: 'Mejorar resistencia' },
  { value: 'mobility', label: 'Mejorar movilidad' },
  { value: 'condition', label: 'Mejorar condición física' },
  { value: 'maintain', label: 'Mantener peso' },
  { value: 'recomp', label: 'Recomposición corporal' },
  { value: 'posture', label: 'Mejorar postura' },
  { value: 'general', label: 'Entrenamiento general' },
];

export const GOAL_LABELS: Record<string, string> = Object.fromEntries(GOALS.map((g) => [g.value, g.label]));

export const HEALTH_CONDITIONS: { value: string; label: string }[] = [
  { value: 'injury', label: 'Lesi��n actual' },
  { value: 'pain_current', label: 'Dolor actual' },
  { value: 'joint_issues', label: 'Problemas articulares' },
  { value: 'back_issues', label: 'Problemas de espalda' },
  { value: 'knee_issues', label: 'Problemas de rodilla' },
  { value: 'shoulder_issues', label: 'Problemas de hombro' },
  { value: 'hip_issues', label: 'Problemas de cadera' },
  { value: 'elbow_issues', label: 'Problemas de codo' },
  { value: 'wrist_issues', label: 'Problemas de mu��eca' },
  { value: 'neck_issues', label: 'Problemas de cuello' },
  { value: 'ankle_issues', label: 'Problemas de tobillo' },
  { value: 'cardiovascular', label: 'Problemas cardiovasculares' },
  { value: 'respiratory', label: 'Problemas respiratorios' },
  { value: 'recent_surgery', label: 'Cirug��a reciente' },
  { value: 'pregnancy', label: 'Embarazo' },
  { value: 'postpartum', label: 'Posparto' },
  { value: 'osteoporosis', label: 'Osteoporosis' },
  { value: 'hypertension', label: 'Hipertensi��n' },
  { value: 'diabetes', label: 'Diabetes' },
  { value: 'other', label: 'Otras condiciones' },
];

export const HEALTH_CONDITION_LABELS: Record<string, string> = Object.fromEntries(
  HEALTH_CONDITIONS.map((c) => [c.value, c.label])
);

export const HOME_EQUIPMENT: { code: string; name: string }[] = [
  { code: 'none', name: 'Sin equipamiento' },
  { code: 'dumbbells', name: 'Mancuernas' },
  { code: 'barbell', name: 'Barra' },
  { code: 'bands', name: 'Bandas elásticas' },
  { code: 'bench', name: 'Banco' },
  { code: 'kettlebell', name: 'Kettlebell' },
  { code: 'pullup_bar', name: 'Barra de dominadas' },
  { code: 'other_home', name: 'Otro equipamiento' },
];

export const GYM_EQUIPMENT: { code: string; name: string }[] = [
  { code: 'dumbbells', name: 'Mancuernas' },
  { code: 'barbell', name: 'Barras' },
  { code: 'cable', name: 'Poleas' },
  { code: 'machine', name: 'Máquinas' },
  { code: 'bench', name: 'Banco' },
  { code: 'rack', name: 'Rack / jaula' },
  { code: 'leg_press', name: 'Prensa de piernas' },
  { code: 'stationary_bike', name: 'Bicicleta estática' },
  { code: 'treadmill', name: 'Caminadora' },
  { code: 'elliptical', name: 'Elíptica' },
  { code: 'rower', name: 'Máquina de remo' },
  { code: 'bands', name: 'Bandas elásticas' },
  { code: 'other_gym', name: 'Otros' },
];

export const EQUIPMENT_LABELS: Record<string, string> = Object.fromEntries([
  ...HOME_EQUIPMENT.map((e) => [e.code, e.name]),
  ...GYM_EQUIPMENT.map((e) => [e.code, e.name]),
]);

export const LEVEL_LABELS: Record<string, string> = {
  beginner: 'Básico / Principiante',
  intermediate: 'Intermedio',
  advanced: 'Avanzado',
};

export const SEX_LABELS: Record<string, string> = {
  male: 'Hombre',
  female: 'Mujer',
  other: 'Otro',
};

export const MUSCLE_LABELS: Record<string, string> = {
  chest: 'Pecho',
  back: 'Espalda',
  shoulders: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  core: 'Core',
  glutes: 'Glúteos',
  quads: 'Cuádriceps',
  hamstrings: 'Isquiotibiales',
  calves: 'Pantorrillas',
  forearms: 'Antebrazos',
  full_body: 'Cuerpo completo',
};

export const PHASE_LABELS: Record<string, string> = {
  warmup: 'Calentamiento',
  main: 'Principal',
  accessory: 'Accesorios',
  core: 'Core',
  cooldown: 'Enfriamiento',
};

export const MEASURE_LABELS: Record<string, string> = {
  weight: 'Peso',
  height: 'Altura',
  neck: 'Cuello',
  shoulders: 'Hombros',
  chest: 'Pecho',
  underbust: 'Debajo del pecho',
  waist: 'Cintura',
  abdomen: 'Abdomen',
  hips: 'Cadera',
  armRight: 'Brazo derecho',
  armLeft: 'Brazo izquierdo',
  forearmRight: 'Antebrazo derecho',
  forearmLeft: 'Antebrazo izquierdo',
  wristRight: 'Muñeca derecha',
  wristLeft: 'Muñeca izquierda',
  thighRight: 'Muslo derecho',
  thighLeft: 'Muslo izquierdo',
  calfRight: 'Pantorrilla derecha',
  calfLeft: 'Pantorrilla izquierda',
  ankleRight: 'Tobillo derecho',
  ankleLeft: 'Tobillo izquierdo',
};

export const BODY_MEASURES = [
  { key: 'shoulders', label: 'Hombros', area: 'shoulders', group: 'chest' },
  { key: 'chest', label: 'Pecho', area: 'chest', group: 'chest' },
  { key: 'underbust', label: 'Debajo del pecho', area: 'underbust', group: 'chest' },
  { key: 'waist', label: 'Cintura', area: 'waist', group: 'waist' },
  { key: 'abdomen', label: 'Abdomen', area: 'abdomen', group: 'waist' },
  { key: 'hips', label: 'Cadera', area: 'hips', group: 'hips' },
  { key: 'armRight', label: 'Brazo derecho', area: 'armRight', group: 'arm_r' },
  { key: 'armLeft', label: 'Brazo izquierdo', area: 'armLeft', group: 'arm_l' },
  { key: 'forearmRight', label: 'Antebrazo derecho', area: 'forearmRight', group: 'arm_r' },
  { key: 'forearmLeft', label: 'Antebrazo izquierdo', area: 'forearmLeft', group: 'arm_l' },
  { key: 'wristRight', label: 'Muñeca derecha', area: 'wristRight', group: 'arm_r' },
  { key: 'wristLeft', label: 'Muñeca izquierda', area: 'wristLeft', group: 'arm_l' },
  { key: 'thighRight', label: 'Muslo derecho', area: 'thighRight', group: 'leg_r' },
  { key: 'thighLeft', label: 'Muslo izquierdo', area: 'thighLeft', group: 'leg_l' },
  { key: 'calfRight', label: 'Pantorrilla derecha', area: 'calfRight', group: 'leg_r' },
  { key: 'calfLeft', label: 'Pantorrilla izquierda', area: 'calfLeft', group: 'leg_l' },
  { key: 'ankleRight', label: 'Tobillo derecho', area: 'ankleRight', group: 'leg_r' },
  { key: 'ankleLeft', label: 'Tobillo izquierdo', area: 'ankleLeft', group: 'leg_l' },
] as const;

export const RATING_LABELS: Record<string, string> = {
  too_easy: 'Demasiado fácil',
  easy: 'Fácil',
  adequate: 'Adecuada',
  hard: 'Difícil',
  too_hard: 'Demasiado difícil',
};

export const MODE_LABELS: Record<string, string> = {
  full: 'Completa',
  quick: 'Rápida',
  'no-idea': 'No sé qué hacer',
};

export const CONFIDENCE_LABELS: Record<string, string> = {
  Alta: 'Alta',
  Media: 'Media',
  Baja: 'Baja',
};

export const BMI_LABELS: Record<string, string> = {
  underweight: 'Bajo peso',
  normal: 'Normal',
  overweight: 'Sobrepeso',
  obese: 'Obesidad',
};
