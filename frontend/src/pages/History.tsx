import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { History as HistoryIcon, Trash2, Flame } from 'lucide-react';
import { api } from '../lib/api';
import type { WorkoutSession } from '../lib/types';
import { Badge, Card, EmptyState, PageTitle, Spinner } from '../components/ui';
import { fmtDate, fmtDateTime, fmtDuration } from '../lib/format';

export default function History() {
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSessions(await api<WorkoutSession[]>('/workouts/history/all?limit=100'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const remove = async (id: string) => {
    await api(`/workouts/session/${id}`, { method: 'DELETE' });
    await load();
  };

  if (loading) {
    return <div className="flex min-h-[50vh] items-center justify-center"><Spinner size="lg" /></div>;
  }

  if (sessions.length === 0) {
    return (
      <div className="space-y-6">
        <PageTitle title="Historial" subtitle="Todas tus sesiones completadas." />
        <EmptyState
          icon={<HistoryIcon className="h-6 w-6" />}
          title="Aún no hay entrenamientos"
          subtitle="Completa tu primera sesión para ver tu historial."
        />
      </div>
    );
  }

  const totalMinutes = sessions.reduce((a, s) => a + (s.durationSeconds ?? 0) / 60, 0);
  const kcal = sessions.reduce((a, s) => a + (s.caloriesEstimated ?? 0), 0);

  return (
    <div className="space-y-6">
      <PageTitle title="Historial" subtitle={`${sessions.length} sesiones · ${Math.round(totalMinutes)} min · ~${Math.round(kcal)} kcal`} />

      <div className="grid grid-cols-3 gap-3">
        <MiniStat label="Sesiones" value={String(sessions.length)} />
        <MiniStat label="Minutos totales" value={String(Math.round(totalMinutes))} />
        <MiniStat label="Semanas activas" value={String(new Set(sessions.map((s) => s.startedAt.slice(0, 10).split('-').slice(0, 2).join('-'))).size)} />
      </div>

      <div className="space-y-3">
        {sessions.map((s, i) => (
          <motion.div key={s.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
            <Card className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-100">{s.workoutPlan?.name ?? 'Entrenamiento'}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{fmtDateTime(s.startedAt)}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {s.durationSeconds != null && <Badge color="info">{fmtDuration(s.durationSeconds)}</Badge>}
                    {s.caloriesEstimated != null && (
                      <Badge color="warning"><Flame className="h-3 w-3" /> ~{Math.round(s.caloriesEstimated)} kcal</Badge>
                    )}
                    {s.difficultyRating != null && <Badge>Dificultad {s.difficultyRating}/5</Badge>}
                    {s.painReported && <Badge color="danger">Dolor reportado</Badge>}
                  </div>
                  {s.comments && <p className="mt-2 text-sm text-slate-400">“{s.comments}”</p>}
                  {s.feedback?.rating && (
                    <p className="mt-1 text-xs text-slate-500">Percepción: {s.feedback.rating.replace(/_/g, ' ')}</p>
                  )}
                </div>
                <button onClick={() => remove(s.id)} className="rounded-lg p-2 text-slate-600 hover:bg-rose-500/10 hover:text-rose-400">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4 text-center">
      <p className="text-2xl font-bold text-slate-50">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </Card>
  );
}
