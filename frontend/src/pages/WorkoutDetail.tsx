import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Play, Clock, Flame, Star } from 'lucide-react';
import { api } from '../lib/api';
import type { WorkoutPlan } from '../lib/types';
import { Badge, Button, Card, EmptyState, PageTitle, Spinner, clsx } from '../components/ui';
import { CONFIDENCE_LABELS, GOAL_LABELS, LEVEL_LABELS, PHASE_LABELS } from '../lib/format';
import { ExerciseAnimation } from '../components/ExerciseAnimation';

export default function WorkoutDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    api<WorkoutPlan>(`/workouts/${id}`).then(setPlan).finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="flex min-h-[50vh] items-center justify-center"><Spinner size="lg" /></div>;
  }

  if (!plan) {
    return <EmptyState icon={<Star className="h-6 w-6" />} title="Rutina no encontrada" action={<Link to="/workouts" className="text-brand-400">Volver a rutinas</Link>} />;
  }

  const phases = ['warmup', 'main', 'accessory', 'core', 'cooldown'].filter((p) => plan.exercises.some((e) => e.phase === p));

  return (
    <div className="space-y-6">
      <button onClick={() => navigate('/workouts')} className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200">
        <ArrowLeft className="h-4 w-4" /> Rutinas
      </button>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            {plan.isCurrent && <Star className="h-4 w-4 fill-brand-400 text-brand-400" />}
            <h1 className="text-2xl font-bold tracking-tight text-slate-50">{plan.name}</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">{GOAL_LABELS[plan.objective] ?? plan.objective}</p>
        </div>
        <Button size="lg" onClick={() => navigate(`/train/${plan.id}`)}>
          <Play className="h-4 w-4" /> Empezar entrenamiento
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge color="primary">Confianza {CONFIDENCE_LABELS[plan.confidence >= 0.8 ? 'Alta' : plan.confidence >= 0.5 ? 'Media' : 'Baja']}</Badge>
        <Badge color="info"><Clock className="h-3 w-3" /> {plan.durationMinutes} min</Badge>
        <Badge><Flame className="h-3 w-3" /> {LEVEL_LABELS[plan.level] ?? plan.level}</Badge>
        <Badge>{plan.exercises.length} ejercicios</Badge>
      </div>

      {phases.map((phase) => (
        <Card key={phase}>
          <div className="border-b border-slate-800/80 px-5 py-3.5">
            <h3 className="text-sm font-semibold text-slate-100">{PHASE_LABELS[phase] ?? phase}</h3>
          </div>
          <div className="divide-y divide-slate-800/60">
            {plan.exercises.filter((e) => e.phase === phase).map((e, idx) => (
              <div key={e.id} className="flex items-center gap-4 px-5 py-3.5">
                <ExerciseAnimation exercise={e.exercise} size="sm" />
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-xs font-bold text-slate-300">{idx + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-100">{e.exercise.name}</p>
                  <p className="text-xs text-slate-500">
                    {e.exercise.primaryMuscles.split(',').slice(0, 2).join(', ')}
                    {e.notes && <span className="ml-2 text-amber-400/80">· {e.notes}</span>}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold text-brand-400">{e.sets}×{e.reps}</p>
                  <p className="text-xs text-slate-600">{e.restSeconds ?? 0}s descanso</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
