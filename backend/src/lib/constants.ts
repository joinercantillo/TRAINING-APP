export const MEASURE_KEYS = [
  'weight',
  'height',
  'neck',
  'shoulders',
  'chest',
  'underbust',
  'waist',
  'abdomen',
  'hips',
  'armRight',
  'armLeft',
  'forearmRight',
  'forearmLeft',
  'wristRight',
  'wristLeft',
  'thighRight',
  'thighLeft',
  'calfRight',
  'calfLeft',
  'ankleRight',
  'ankleLeft',
] as const;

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

export const MEASURE_GUIDES: Record<
  string,
  { location: string; posture: string; tape: string; errors: string[]; tip: string }
> = {
  neck: {
    location: 'En el punto más estrecho del cuello, justo debajo de la laringe.',
    posture: 'De pie, relajado, mirando al frente.',
    tape: 'Horizontal, paralela al suelo.',
    errors: ['Medir sobre la nuez de Adán', 'Apretar la cinta'],
    tip: 'Mantén la cabeza erguida y respira con normalidad.',
  },
  shoulders: {
    location: 'Rodeando los hombros, a la altura de los deltoides.',
    posture: 'De pie, brazos relajados a los lados.',
    tape: 'Horizontal, por el punto más ancho de los hombros.',
    errors: ['Brazos levantados', 'Encoger hombros'],
    tip: 'Pide ayuda a otra persona para mayor precisión.',
  },
  chest: {
    location: 'Al nivel del pezón, rodeando el pecho.',
    posture: 'De pie, brazos relajados, respirando de forma normal.',
    tape: 'Horizontal por la parte más prominente del pecho.',
    errors: ['Inflar el pecho', 'Cinta inclinada'],
    tip: 'Mide al final de una exhalación normal.',
  },
  underbust: {
    location: 'Justo debajo del pecho, en el pliegue inframamario.',
    posture: 'De pie, brazos relajados.',
    tape: 'Horizontal, ajustada pero sin apretar.',
    errors: ['Medir sobre el pecho', 'Apretar demasiado'],
    tip: 'Sin sujetador para mayor precisión.',
  },
  waist: {
    location: 'En la parte más estrecha del torso, entre las costillas y el ombligo.',
    posture: 'De pie, abdomen relajado, brazos a los lados.',
    tape: 'Horizontal, alrededor de la cintura natural.',
    errors: ['Chupar el abdomen', 'Medir sobre la ropa gruesa'],
    tip: 'Mide al final de una exhalación, sin comprimir.',
  },
  abdomen: {
    location: 'A la altura del ombligo.',
    posture: 'De pie, abdomen relajado.',
    tape: 'Horizontal, rodeando el ombligo.',
    errors: ['Contraer el abdomen', 'Cinta inclinada'],
    tip: 'Mantén la postura natural, sin alterar tu respiración.',
  },
  hips: {
    location: 'En la parte más prominente de los glúteos.',
    posture: 'De pie, pies juntos.',
    tape: 'Horizontal, rodeando la parte más ancha de la cadera.',
    errors: ['Medir sobre los huesos de la cadera', 'Pies separados'],
    tip: 'Mide en la zona más ancha, sin comprimir.',
  },
  armRight: {
    location: 'A la altura de la parte más ancha del bíceps.',
    posture: 'Brazo relajado al costado, sin flexionar.',
    tape: 'Perpendicular al eje del brazo.',
    errors: ['Flexionar el brazo', 'Apretar el músculo'],
    tip: 'Alterna entre brazo derecho e izquierdo el mismo día.',
  },
  armLeft: {
    location: 'A la altura de la parte más ancha del bíceps.',
    posture: 'Brazo relajado al costado, sin flexionar.',
    tape: 'Perpendicular al eje del brazo.',
    errors: ['Flexionar el brazo', 'Apretar el músculo'],
    tip: 'Alterna entre brazo derecho e izquierdo el mismo día.',
  },
  forearmRight: {
    location: 'En la parte más ancha del antebrazo, cerca del codo.',
    posture: 'Brazo relajado, palma mirando al frente.',
    tape: 'Perpendicular al eje del antebrazo.',
    errors: ['Flexionar la muñeca', 'Apretar'],
    tip: 'Mantén el brazo totalmente relajado.',
  },
  forearmLeft: {
    location: 'En la parte más ancha del antebrazo, cerca del codo.',
    posture: 'Brazo relajado, palma mirando al frente.',
    tape: 'Perpendicular al eje del antebrazo.',
    errors: ['Flexionar la muñeca', 'Apretar'],
    tip: 'Mantén el brazo totalmente relajado.',
  },
  wristRight: {
    location: 'En el punto más estrecho de la muñeca, bajo el hueso.',
    posture: 'Brazo relajado.',
    tape: 'Horizontal, sin apretar.',
    errors: ['Medir sobre la ropa', 'Apretar'],
    tip: 'Cinta justa, no apretada.',
  },
  wristLeft: {
    location: 'En el punto más estrecho de la muñeca, bajo el hueso.',
    posture: 'Brazo relajado.',
    tape: 'Horizontal, sin apretar.',
    errors: ['Medir sobre la ropa', 'Apretar'],
    tip: 'Cinta justa, no apretada.',
  },
  thighRight: {
    location: 'En la parte más ancha del muslo, justo bajo el pliegue del glúteo.',
    posture: 'De pie, piernas ligeramente separadas, peso repartido.',
    tape: 'Horizontal, alrededor del muslo.',
    errors: ['Contraer el muslo', 'Peso en una sola pierna'],
    tip: 'Distribuye el peso entre ambas piernas.',
  },
  thighLeft: {
    location: 'En la parte más ancha del muslo, justo bajo el pliegue del glúteo.',
    posture: 'De pie, piernas ligeramente separadas, peso repartido.',
    tape: 'Horizontal, alrededor del muslo.',
    errors: ['Contraer el muslo', 'Peso en una sola pierna'],
    tip: 'Distribuye el peso entre ambas piernas.',
  },
  calfRight: {
    location: 'En la parte más ancha de la pantorrilla.',
    posture: 'De pie, peso repartido.',
    tape: 'Horizontal, alrededor de la pantorrilla.',
    errors: ['Contraer la pantorrilla', 'Cinta inclinada'],
    tip: 'Sin zapatos para mayor precisión.',
  },
  calfLeft: {
    location: 'En la parte más ancha de la pantorrilla.',
    posture: 'De pie, peso repartido.',
    tape: 'Horizontal, alrededor de la pantorrilla.',
    errors: ['Contraer la pantorrilla', 'Cinta inclinada'],
    tip: 'Sin zapatos para mayor precisión.',
  },
  ankleRight: {
    location: 'En el punto más estrecho del tobillo, sobre el hueso.',
    posture: 'Sentado, pie apoyado en el suelo.',
    tape: 'Horizontal, sin apretar.',
    errors: ['Medir sobre la ropa', 'Apretar'],
    tip: 'Cinta justa, no apretada.',
  },
  ankleLeft: {
    location: 'En el punto más estrecho del tobillo, sobre el hueso.',
    posture: 'Sentado, pie apoyado en el suelo.',
    tape: 'Horizontal, sin apretar.',
    errors: ['Medir sobre la ropa', 'Apretar'],
    tip: 'Cinta justa, no apretada.',
  },
};

export const GOALS = [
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
] as const;

export const GOAL_LABELS: Record<string, string> = Object.fromEntries(
  GOALS.map((g) => [g.value, g.label]),
);

export const EXPERIENCE_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;

export const EXPERIENCE_LABELS: Record<string, string> = {
  beginner: 'Básico / Principiante',
  intermediate: 'Intermedio',
  advanced: 'Avanzado',
};

export const SEX_LABELS: Record<string, string> = {
  male: 'Hombre',
  female: 'Mujer',
  other: 'Otro',
};

export const MUSCLES = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'core',
  'glutes',
  'quads',
  'hamstrings',
  'calves',
  'forearms',
  'full_body',
] as const;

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

export const PATTERNS = [
  'push',
  'pull',
  'squat',
  'hinge',
  'lunge',
  'core',
  'shoulder',
  'carry',
  'mobility',
  'balance',
  'cardio',
] as const;

export const PATTERN_LABELS: Record<string, string> = {
  push: 'Empuje',
  pull: 'Tracción',
  squat: 'Dominante de rodilla',
  hinge: 'Dominante de cadera',
  lunge: 'Zancadas',
  core: 'Core',
  shoulder: 'Hombros',
  carry: 'Carga',
  mobility: 'Movilidad',
  balance: 'Equilibrio',
  cardio: 'Cardio',
};

export const HEALTH_CONDITIONS = [
  { value: 'injury', label: 'Lesión actual', contra: ['all'] },
  { value: 'pain_current', label: 'Dolor actual', contra: ['all'] },
  { value: 'joint_issues', label: 'Problemas articulares', contra: ['squat', 'lunge'] },
  { value: 'back_issues', label: 'Problemas de espalda', contra: ['hinge', 'squat', 'carry'] },
  { value: 'knee_issues', label: 'Problemas de rodilla', contra: ['squat', 'lunge'] },
  { value: 'shoulder_issues', label: 'Problemas de hombro', contra: ['push', 'shoulder'] },
  { value: 'hip_issues', label: 'Problemas de cadera', contra: ['squat', 'lunge', 'hinge', 'carry'] },
  { value: 'elbow_issues', label: 'Problemas de codo', contra: ['push', 'pull'] },
  { value: 'wrist_issues', label: 'Problemas de muñeca', contra: ['push', 'pull', 'carry', 'core'] },
  { value: 'neck_issues', label: 'Problemas de cuello', contra: ['core'] },
  { value: 'ankle_issues', label: 'Problemas de tobillo', contra: ['squat', 'lunge', 'cardio', 'balance'] },
  { value: 'cardiovascular', label: 'Problemas cardiovasculares', contra: ['cardio'] },
  { value: 'respiratory', label: 'Problemas respiratorios', contra: ['cardio'] },
  { value: 'recent_surgery', label: 'Cirugía reciente', contra: ['all'] },
  { value: 'pregnancy', label: 'Embarazo', contra: ['all'] },
  { value: 'postpartum', label: 'Posparto', contra: ['all'] },
  { value: 'osteoporosis', label: 'Osteoporosis', contra: ['hinge', 'squat'] },
  { value: 'hypertension', label: 'Hipertensión', contra: ['carry'] },
  { value: 'diabetes', label: 'Diabetes', contra: [] },
  { value: 'other', label: 'Otras condiciones', contra: ['all'] },
] as const;

// Zonas corporales afectadas por cada condición de salud
export const CONDITION_ZONES: Record<string, string[]> = {
  injury: ['all'],
  pain_current: ['all'],
  joint_issues: ['knee', 'hip', 'shoulder', 'elbow', 'wrist', 'ankle'],
  back_issues: ['back'],
  knee_issues: ['knee'],
  shoulder_issues: ['shoulder'],
  hip_issues: ['hip'],
  elbow_issues: ['elbow'],
  wrist_issues: ['wrist'],
  neck_issues: ['neck'],
  ankle_issues: ['ankle'],
};

export const HOME_EQUIPMENT = [
  { code: 'none', name: 'Sin equipamiento', category: 'home' },
  { code: 'dumbbells', name: 'Mancuernas', category: 'home' },
  { code: 'barbell', name: 'Barra', category: 'home' },
  { code: 'bands', name: 'Bandas elásticas', category: 'home' },
  { code: 'bench', name: 'Banco', category: 'home' },
  { code: 'kettlebell', name: 'Kettlebell', category: 'home' },
  { code: 'pullup_bar', name: 'Barra de dominadas', category: 'home' },
  { code: 'other_home', name: 'Otro equipamiento', category: 'home' },
] as const;

export const GYM_EQUIPMENT = [
  { code: 'dumbbells', name: 'Mancuernas', category: 'gym' },
  { code: 'barbell', name: 'Barras', category: 'gym' },
  { code: 'cable', name: 'Poleas', category: 'gym' },
  { code: 'machine', name: 'Máquinas', category: 'gym' },
  { code: 'bench', name: 'Banco', category: 'gym' },
  { code: 'rack', name: 'Rack / jaula', category: 'gym' },
  { code: 'leg_press', name: 'Prensa de piernas', category: 'gym' },
  { code: 'stationary_bike', name: 'Bicicleta estática', category: 'gym' },
  { code: 'treadmill', name: 'Caminadora', category: 'gym' },
  { code: 'elliptical', name: 'Elíptica', category: 'gym' },
  { code: 'rower', name: 'Máquina de remo', category: 'gym' },
  { code: 'bands', name: 'Bandas elásticas', category: 'gym' },
  { code: 'other_gym', name: 'Otros', category: 'gym' },
] as const;

export const EQUIPMENT_LABELS: Record<string, string> = Object.fromEntries([
  ...HOME_EQUIPMENT.map((e) => [e.code, e.name]),
  ...GYM_EQUIPMENT.map((e) => [e.code, e.name]),
]);

export const CONDITION_WARNINGS: Record<string, string> = {
  injury: 'Has declarado una lesión. Antes de entrenar, consulta a un profesional de salud. Los ejercicios con riesgo serán excluidos de tus rutinas.',
  pain_current: 'Has declarado dolor actual. No continúes con actividades que aumenten el dolor y consulta a un profesional de salud.',
  joint_issues: 'Tienes problemas articulares declarados. Se limitarán ejercicios de impacto y alto rango. Consulta a un profesional si el dolor aparece.',
  back_issues: 'Tienes problemas de espalda declarados. Se excluirán ejercicios de carga axial y flexión intensa. Considera consultar a un profesional.',
  knee_issues: 'Tienes problemas de rodilla declarados. Se excluirán sentadillas profundas y zancadas. Consulta a un profesional antes de continuar.',
  shoulder_issues: 'Tienes problemas de hombro declarados. Se excluirán empujes por encima de la cabeza. Consulta a un profesional.',
  hip_issues: 'Tienes problemas de cadera declarados. Se limitarán sentadillas, zancadas y bisagras profundas. Consulta a un profesional.',
  elbow_issues: 'Tienes problemas de codo declarados. Se excluirán empujes y tracciones exigentes. Consulta a un profesional.',
  wrist_issues: 'Tienes problemas de muñeca declarados. Se excluirán ejercicios con apoyo o carga en las manos. Consulta a un profesional.',
  neck_issues: 'Tienes problemas de cuello declarados. Se evitarán abdominales que tensionen el cuello. Consulta a un profesional.',
  ankle_issues: 'Tienes problemas de tobillo declarados. Se limitarán zancadas, saltos y ejercicios de equilibrio. Consulta a un profesional.',
  cardiovascular: 'Has declarado problemas cardiovasculares. No realices actividad intensa sin autorización médica.',
  respiratory: 'Has declarado problemas respiratorios. Evita esfuerzos máximos y consulta a tu médico.',
  recent_surgery: 'Has declarado una cirugía reciente. No inicies entrenamiento sin autorización médica expresa.',
  pregnancy: 'Embarazo declarado. Solo realiza actividad física con autorización de tu profesional de salud y bajo supervisión.',
  postpartum: 'Posparto declarado. Requiere autorización profesional antes de retomar la actividad física.',
  osteoporosis: 'Osteoporosis declarada. Se excluyen impactos y flexiones profundas. Consulta a tu médico.',
  hypertension: 'Hipertensión declarada. Evita esfuerzos con bloqueo de respiración (valsalva) y cargas pesadas.',
  diabetes: 'Diabetes declarada. Controla la glucosa antes de entrenar y consulta a tu médico.',
  other: 'Has declarado otras condiciones. Consulta a un profesional de salud antes de iniciar.',
};

export const TIME_OPTIONS = [15, 20, 30, 45, 60, 90];
export const DAYS_OPTIONS = [1, 2, 3, 4, 5, 6, 7];
