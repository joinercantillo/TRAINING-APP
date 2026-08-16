export interface ReminderItem {
  id: string;
  icon: string;
  title: string;
  message: string;
  time: string;
  enabled: boolean;
}

export interface ReminderConfig {
  enabled: boolean;
  items: ReminderItem[];
}

export const DEFAULT_REMINDERS: ReminderItem[] = [
  { id: 'agua-manana', icon: '💧', title: 'Hidrátate', message: 'Bebe un vaso de agua para mantenerte hidratado.', time: '10:00', enabled: true },
  { id: 'pausa-activa', icon: '🧘', title: 'Pausa activa', message: 'Levántate, estira y camina 5 minutos.', time: '11:30', enabled: true },
  { id: 'comida', icon: '🥗', title: 'Come equilibrado', message: 'Elige una comida rica en proteínas y vegetales.', time: '13:00', enabled: true },
  { id: 'agua-tarde', icon: '💧', title: 'Hidrátate', message: 'Otra vez por agua: tu cuerpo te lo agradece.', time: '16:30', enabled: true },
  { id: 'entrenamiento', icon: '🏃', title: 'Hora de moverte', message: 'Es buen momento para tu rutina de hoy.', time: '19:00', enabled: true },
  { id: 'dormir', icon: '😴', title: 'Hora de dormir', message: 'Acuéstate pronto para una buena recuperación.', time: '22:30', enabled: true },
];

const KEY = 'fitbody_reminders';
const FIRED_PREFIX = 'fitbody_reminder_fired_';

export function loadReminders(): ReminderConfig {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { enabled: true, items: DEFAULT_REMINDERS };
    const parsed = JSON.parse(raw) as ReminderConfig;
    return { enabled: parsed.enabled ?? true, items: parsed.items ?? DEFAULT_REMINDERS };
  } catch {
    return { enabled: true, items: DEFAULT_REMINDERS };
  }
}

export function saveReminders(cfg: ReminderConfig) {
  localStorage.setItem(KEY, JSON.stringify(cfg));
}

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function dueReminder(cfg: ReminderConfig, now: Date): ReminderItem | null {
  if (!cfg.enabled) return null;
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const day = todayKey();
  for (const it of cfg.items) {
    if (!it.enabled || it.time !== hhmm) continue;
    const key = `${FIRED_PREFIX}${it.id}_${day}`;
    if (localStorage.getItem(key)) continue;
    localStorage.setItem(key, '1');
    return it;
  }
  return null;
}
