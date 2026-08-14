import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Plus, CalendarPlus, Trash2, Dumbbell, CheckCircle2 } from 'lucide-react';
import { api } from '../lib/api';
import { Badge, Button, Card, EmptyState, Input, Modal, PageTitle, Select, Spinner, clsx } from '../components/ui';
import { fmtDate } from '../lib/format';

interface CalEvent {
  id: string;
  date: string;
  type: string;
  title: string;
  details?: string;
}

interface CalSession {
  id: string;
  startedAt: string;
  completedAt?: string;
  workoutPlan: { name: string } | null;
}

const typeColors: Record<string, string> = {
  workout: 'bg-brand-500/15 text-brand-300 border-brand-500/30',
  rest: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  weight: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  measurements: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  goal: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export default function CalendarPage() {
  const [month, setMonth] = useState(() => new Date());
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [sessions, setSessions] = useState<CalSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [daysPerWeek, setDaysPerWeek] = useState(3);
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0, 10), type: 'workout', title: '', details: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const monthIso = month.toISOString();
      const data = await api<{ events: CalEvent[]; sessions: CalSession[] }>(`/calendar?month=${encodeURIComponent(monthIso)}`);
      setEvents(data.events);
      setSessions(data.sessions);
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { load(); }, [load]);

  const grid = useMemo(() => {
    const year = month.getFullYear();
    const m = month.getMonth();
    const first = new Date(year, m, 1);
    const daysInMonth = new Date(year, m + 1, 0).getDate();
    const startPad = first.getDay(); // 0 = Sunday
    const cells: (number | null)[] = [...Array(startPad).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
    return cells;
  }, [month]);

  const dayKey = (d: number) => {
    const y = month.getFullYear();
    const mm = String(month.getMonth() + 1).padStart(2, '0');
    return `${y}-${mm}-${String(d).padStart(2, '0')}`;
  };

  const eventsFor = (d: number) => events.filter((e) => e.date.slice(0, 10) === dayKey(d));
  const sessionsFor = (d: number) => sessions.filter((s) => s.startedAt.slice(0, 10) === dayKey(d));

  const addEvent = async () => {
    setSaving(true);
    try {
      await api('/calendar', { method: 'POST', body: { date: new Date(form.date + 'T12:00:00').toISOString(), type: form.type, title: form.title, details: form.details || undefined } });
      setOpen(false);
      setForm((f) => ({ ...f, title: '', details: '' }));
      await load();
    } finally {
      setSaving(false);
    }
  };

  const weeklyPlan = async () => {
    setSaving(true);
    try {
      await api('/calendar/weekly-plan', { method: 'POST', body: { daysPerWeek } });
      setPlanOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    await api(`/calendar/${id}`, { method: 'DELETE' });
    await load();
  };

  const monthLabel = month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <PageTitle
        title="Calendario"
        subtitle="Planifica tus entrenamientos y descansos."
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setPlanOpen(true)}><CalendarPlus className="h-4 w-4" /> Plan semanal</Button>
            <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Evento</Button>
          </div>
        }
      />

      <Card>
        <div className="flex items-center justify-between p-4">
          <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <h2 className="text-base font-bold capitalize text-slate-100">{monthLabel}</h2>
          <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {loading ? (
          <div className="flex h-64 items-center justify-center"><Spinner /></div>
        ) : (
          <div className="grid grid-cols-7 border-t border-slate-800">
            {['D', 'L', 'M', 'X', 'J', 'V', 'S'].map((d) => (
              <div key={d} className="border-b border-slate-800 py-2 text-center text-[11px] font-semibold text-slate-500">{d}</div>
            ))}
            {grid.map((d, i) => {
              if (d == null) return <div key={i} className="min-h-[76px] border-b border-r border-slate-800/50 bg-slate-950/30" />;
              const dayEvents = eventsFor(d);
              const daySessions = sessionsFor(d);
              const isToday = dayKey(d) === todayStr;
              return (
                <div key={i} className={clsx('min-h-[76px] border-b border-r border-slate-800/50 p-1.5', isToday && 'bg-brand-500/5')}>
                  <span className={clsx('flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium', isToday ? 'bg-brand-500 text-slate-950' : 'text-slate-400')}>{d}</span>
                  <div className="mt-1 space-y-1">
                    {dayEvents.map((e) => (
                      <button key={e.id} title={e.title} className={clsx('flex w-full items-center gap-1 truncate rounded-md border px-1.5 py-0.5 text-[10px]', typeColors[e.type] ?? typeColors.workout)}>
                        <Dumbbell className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">{e.title}</span>
                      </button>
                    ))}
                    {daySessions.map((s) => (
                      <div key={s.id} className={clsx('flex items-center gap-1 truncate rounded-md border px-1.5 py-0.5 text-[10px]', s.completedAt ? 'bg-brand-500/15 text-brand-300 border-brand-500/30' : 'border-slate-700 text-slate-400')}>
                        {s.completedAt ? <CheckCircle2 className="h-2.5 w-2.5 shrink-0" /> : <Dumbbell className="h-2.5 w-2.5 shrink-0" />}
                        <span className="truncate">{s.workoutPlan?.name ?? 'Entrenamiento'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Event list for the selected month */}
      {events.length > 0 && (
        <Card>
          <div className="p-5">
            <p className="mb-3 text-sm font-semibold text-slate-100">Eventos del mes</p>
            <div className="space-y-2">
              {events.map((e) => (
                <div key={e.id} className="flex items-center justify-between rounded-xl bg-slate-950/40 px-3.5 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-slate-200">{e.title}</p>
                    <p className="text-xs text-slate-500">{fmtDate(e.date)}{e.details ? ` · ${e.details}` : ''}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{e.type}</Badge>
                    <button onClick={() => remove(e.id)} className="p-1.5 text-slate-600 hover:text-rose-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Nuevo evento">
        <div className="space-y-4">
          <Input label="Fecha" type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
          <Select label="Tipo" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
            <option value="workout">Entrenamiento</option>
            <option value="rest">Descanso</option>
            <option value="weight">Pesaje</option>
            <option value="measurements">Medidas</option>
            <option value="goal">Objetivo</option>
          </Select>
          <Input label="Título" required placeholder="Ej. Sesión de fuerza" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
          <Input label="Detalles (opcional)" placeholder="Notas" value={form.details} onChange={(e) => setForm((f) => ({ ...f, details: e.target.value }))} />
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button className="flex-1" onClick={addEvent} loading={saving} disabled={!form.title}>Guardar</Button>
          </div>
        </div>
      </Modal>

      <Modal open={planOpen} onClose={() => setPlanOpen(false)} title="Planificación semanal">
        <div className="space-y-4">
          <p className="text-sm text-slate-300">Genera eventos de entrenamiento para los próximos días hábiles, intercalados para dejar días de descanso.</p>
          <Select label="Días de entrenamiento a la semana" value={daysPerWeek} onChange={(e) => setDaysPerWeek(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6, 7].map((d) => <option key={d} value={d}>{d}</option>)}
          </Select>
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setPlanOpen(false)}>Cancelar</Button>
            <Button className="flex-1" onClick={weeklyPlan} loading={saving}>Generar</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
