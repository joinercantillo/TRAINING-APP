import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, X, Flame, Info } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { PlanExercise, WorkoutPlan, WorkoutSession } from '../lib/types';
import { Badge, Button, Card, Input, Modal, Spinner, clsx } from '../components/ui';
import { ExerciseAnimation } from '../components/ExerciseAnimation';
import { PHASE_LABELS, RATING_LABELS, fmtTimer } from '../lib/format';

interface LoggedSet {
  exerciseId: string;
  workoutPlanExerciseId?: string;
  setNumber: number;
  repsDone?: number;
  weightKg?: number;
  rpe?: number;
}

export default function Train() {
  const { planId } = useParams<{ planId: string }>();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  const [exIdx, setExIdx] = useState(0);
  const [setIdx, setSetIdx] = useState(0); // 0-indexed within current exercise
  const [elapsed, setElapsed] = useState(0);
  const [restLeft, setRestLeft] = useState(0);
  const [resting, setResting] = useState(false);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [logs, setLogs] = useState<LoggedSet[]>([]);
  const [finishOpen, setFinishOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    difficulty: 3,
    painReported: false,
    rating: 'adequate',
    painNotes: '',
    comments: '',
  });

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!planId) return;
    api<WorkoutPlan>(`/workouts/${planId}`).then(setPlan).finally(() => setLoading(false));
  }, [planId]);

  const start = async () => {
    if (!planId) return;
    setStarting(true);
    try {
      const s = await api<WorkoutSession>(`/workouts/${planId}/start`, { method: 'POST', body: { workoutPlanId: planId } });
      setSession(s);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo iniciar la sesión');
    } finally {
      setStarting(false);
    }
  };

  // Workout timer
  useEffect(() => {
    if (!session || done) return;
    timerRef.current = setInterval(() => {
      setElapsed((s) => (paused ? s : s + 1));
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [session, done, paused]);

  // Rest countdown
  useEffect(() => {
    if (!resting) return;
    const restTimer = setInterval(() => {
      setRestLeft((s) => {
        if (s <= 1) {
          setResting(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(restTimer);
  }, [resting]);

  const exercises = plan?.exercises ?? [];
  const current: PlanExercise | undefined = exercises[exIdx];
  const totalSets = exercises.reduce((a, e) => a + (e.sets ?? 1), 0);
  const loggedCount = logs.length;

  const logSet = (repsDone?: number, weightKg?: number, rpe?: number) => {
    if (!current || !session) return;
    const record: LoggedSet = {
      exerciseId: current.exercise.id,
      workoutPlanExerciseId: current.id,
      setNumber: setIdx + 1,
      repsDone,
      weightKg,
      rpe,
    };
    setLogs((prev) => [...prev.filter((l) => !(l.exerciseId === current.exercise.id && l.setNumber === setIdx + 1)), record]);
    nextSet();
  };

  const nextSet = () => {
    if (!current) return;
    const sets = current.sets ?? 1;
    if (setIdx + 1 < sets) {
      setSetIdx((s) => s + 1);
      setResting(true);
      setRestLeft(current.restSeconds ?? 0);
    } else {
      if (exIdx + 1 < exercises.length) {
        setExIdx((i) => i + 1);
        setSetIdx(0);
        setResting(true);
        setRestLeft(exercises[exIdx + 1].restSeconds ?? 0);
      } else {
        setDone(true);
        setResting(false);
        if (timerRef.current) clearInterval(timerRef.current);
        setFinishOpen(true);
      }
    }
  };

  const skipExercise = () => {
    if (!current || !session) return;
    if (exIdx + 1 < exercises.length) {
      setExIdx((i) => i + 1);
      setSetIdx(0);
      setResting(true);
      setRestLeft(exercises[exIdx + 1].restSeconds ?? 0);
    } else {
      setDone(true);
      setResting(false);
      if (timerRef.current) clearInterval(timerRef.current);
      setFinishOpen(true);
    }
  };

  const finish = async () => {
    if (!session) return;
    setSaving(true);
    setError(null);
    const kcal = Math.round(elapsed * 0.1);
    try {
      await api(`/workouts/session/${session.id}/complete`, {
        method: 'PUT',
        body: {
          durationSeconds: elapsed,
          caloriesEstimated: kcal,
          difficultyRating: form.difficulty,
          painReported: form.painReported,
          comments: form.comments || undefined,
          sets: logs,
          feedback: { rating: form.rating, hadPain: form.painReported, painNotes: form.painNotes || undefined, comments: form.comments || undefined },
        },
      });
      setFinishOpen(false);
      navigate('/history');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo guardar la sesión');
    } finally {
      setSaving(false);
    }
  };

  const restNow = current?.restSeconds ?? 0;

  if (loading) {
    return <div className="flex min-h-[60vh] items-center justify-center"><Spinner size="lg" /></div>;
  }

  if (!plan) {
    return <div className="py-20 text-center text-slate-400">Rutina no encontrada</div>;
  }

  // Intro screen
  if (!session) {
    return (
      <div className="mx-auto max-w-lg space-y-6">
        <button onClick={() => navigate('/workouts')} className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200">
          <ChevronLeft className="h-4 w-4" /> Rutinas
        </button>
        <Card className="p-6 text-center">
          <h1 className="text-xl font-bold text-slate-50">{plan.name}</h1>
          <p className="mt-1 text-sm text-slate-500">{plan.objective}</p>
          <div className="mt-4 flex justify-center gap-2">
            <Badge color="info">{plan.durationMinutes} min aprox.</Badge>
            <Badge>{plan.exercises.length} ejercicios</Badge>
          </div>
          <div className="mt-5 space-y-1.5 text-left">
            {plan.exercises.slice(0, 6).map((e, i) => (
              <div key={e.id} className="flex items-center gap-2 rounded-xl bg-slate-950/50 px-3 py-2 text-sm text-slate-300">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 text-xs font-bold text-slate-400">{i + 1}</span>
                <span className="truncate">{e.exercise.name}</span>
                <span className="ml-auto shrink-0 text-xs text-slate-500">{e.sets}×{e.reps}</span>
              </div>
            ))}
            {plan.exercises.length > 6 && <p className="pt-1 text-center text-xs text-slate-600">+{plan.exercises.length - 6} más</p>}
          </div>
          {error && <p className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
          <Button size="lg" className="mt-6 w-full" onClick={start} loading={starting}>
            <Play className="h-5 w-5" /> Comenzar entrenamiento
          </Button>
        </Card>
      </div>
    );
  }

  // Finish screen (short success)
  if (done && !finishOpen) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-500/20 text-brand-400"><Check className="h-10 w-10" /></div>
        <h1 className="text-2xl font-bold text-slate-50">¡Entrenamiento completado!</h1>
        <p className="text-sm text-slate-500">Has completado {loggedCount} de {totalSets} series.</p>
        <div className="flex gap-3">
          <Button variant="ghost" onClick={() => navigate('/workouts')}>Volver a rutinas</Button>
          <Button onClick={() => navigate('/history')}>Ver historial</Button>
        </div>
      </div>
    );
  }

  // Rest overlay
  if (resting) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
        <p className="text-sm font-medium text-slate-400">Descanso</p>
        <div className="text-7xl font-black tabular-nums text-brand-400">{fmtTimer(restLeft)}</div>
        <div className="h-1.5 w-56 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full bg-brand-500 transition-all" style={{ width: `${restNow ? (restLeft / restNow) * 100 : 0}%` }} />
        </div>
        <Button variant="secondary" onClick={() => { setResting(false); setRestLeft(0); }}>
          Saltar descanso
        </Button>
        <button onClick={() => { setResting(false); setRestLeft(0); setDone(true); setFinishOpen(true); }} className="text-xs text-slate-500">
          Terminar entrenamiento
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-500 text-xl font-black text-slate-950">{exIdx + 1}</span>
          <div>
            <p className="text-sm font-semibold text-slate-100">{current?.exercise.name}</p>
            <p className="text-xs text-slate-500">{PHASE_LABELS[current?.phase ?? ''] ?? current?.phase} · Serie {setIdx + 1} de {current?.sets ?? 1}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-bold tabular-nums text-slate-200">
            <Flame className="mr-1 inline h-3.5 w-3.5 text-brand-500" />
            {fmtTimer(elapsed)}
          </div>
          <button onClick={() => setPaused((p) => !p)} className="rounded-xl bg-slate-800 p-2.5 text-slate-300 hover:bg-slate-700">
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Progress */}
      <div className="flex h-2 overflow-hidden rounded-full bg-slate-800">
        <div className="h-full bg-gradient-to-r from-brand-600 to-brand-400 transition-all" style={{ width: `${totalSets ? (loggedCount / totalSets) * 100 : 0}%` }} />
      </div>

      {/* Exercise card */}
      <Card className="overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div key={current?.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.18 }}>
            <div className="p-6">
              <div className="flex flex-wrap gap-2">
                <Badge color="info">{current?.exercise.primaryMuscles.split(',').slice(0, 3).join(' · ')}</Badge>
                <Badge>{current?.exercise.level}</Badge>
                <Badge color="warning">{current?.exercise.difficulty}/5</Badge>
              </div>
              <h2 className="mt-3 text-2xl font-bold text-slate-50">{current?.exercise.name}</h2>
              <div className="mt-3 flex justify-center">
                <ExerciseAnimation exercise={current?.exercise} size="lg" />
              </div>
              <div className="mt-3 flex items-end gap-6">
                <div>
                  <p className="text-4xl font-black text-brand-400">{current?.sets}×{current?.reps}</p>
                  <p className="text-xs text-slate-500">series × reps</p>
                </div>
                <div>
                  <p className="text-xl font-semibold text-slate-200">{current?.restSeconds ?? 0}s</p>
                  <p className="text-xs text-slate-500">descanso</p>
                </div>
              </div>

              <button onClick={() => setShowInstructions((s) => !s)} className="mt-4 flex items-center gap-2 text-sm font-medium text-brand-400 hover:text-brand-300">
                <Info className="h-4 w-4" /> {showInstructions ? 'Ocultar' : 'Ver'} instrucciones
              </button>
              {showInstructions && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="overflow-hidden">
                  <div className="mt-3 rounded-xl bg-slate-950/60 p-4 text-sm text-slate-300">
                    <p className="whitespace-pre-line">{current?.exercise.instructions}</p>
                    {current?.notes && <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-amber-300">{current.notes}</p>}
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Set logging */}
        <div className="border-t border-slate-800/80 p-6">
          <p className="mb-3 text-xs font-medium text-slate-500">Registra la serie {setIdx + 1}</p>
          {paused && (
            <div className="mb-3 rounded-xl bg-amber-500/10 px-3 py-2 text-center text-sm text-amber-300">Entrenamiento en pausa</div>
          )}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Button variant="secondary" onClick={() => logSet(undefined, undefined, undefined)}>
              <RotateCcw className="h-4 w-4" /> Sin datos
            </Button>
            <Button onClick={() => logSet()}>
              <Check className="h-4 w-4" /> Serie hecha
            </Button>
            <Button variant="outline" onClick={() => skipExercise()}>
              <X className="h-4 w-4" /> Omitir ejercicio
            </Button>
          </div>
        </div>
      </Card>

      {/* Logged sets list */}
      {logs.length > 0 && (
        <Card>
          <div className="p-5">
            <p className="mb-2 text-xs font-medium text-slate-500">Series registradas ({logs.length}/{totalSets})</p>
            <div className="flex flex-wrap gap-1.5">
              {logs.map((l, i) => (
                <span key={i} className="rounded-full bg-brand-500/15 px-2.5 py-1 text-xs font-medium text-brand-300">
                  {exercises.find((e) => e.id === l.workoutPlanExerciseId)?.exercise.name ?? 'Serie'} #{l.setNumber}
                </span>
              ))}
            </div>
          </div>
        </Card>
      )}

      <div className="flex gap-3 pb-8">
        <Button variant="ghost" className="flex-1" onClick={() => { setDone(true); setFinishOpen(true); if (timerRef.current) clearInterval(timerRef.current); }}>
          Terminar
        </Button>
        <Button variant="secondary" className="flex-1" onClick={() => { setResting(true); setRestLeft(restNow); }}>
          Descanso ({restNow}s)
        </Button>
      </div>

      {/* Finish modal */}
      <Modal open={finishOpen} onClose={() => { if (!saving) setFinishOpen(false); }} title="Resumen del entrenamiento">
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-slate-950/60 p-3">
              <p className="text-lg font-bold text-brand-400">{fmtTimer(elapsed)}</p>
              <p className="text-[11px] text-slate-500">Duración</p>
            </div>
            <div className="rounded-xl bg-slate-950/60 p-3">
              <p className="text-lg font-bold text-brand-400">{loggedCount}/{totalSets}</p>
              <p className="text-[11px] text-slate-500">Series</p>
            </div>
            <div className="rounded-xl bg-slate-950/60 p-3">
              <p className="text-lg font-bold text-brand-400">{Math.round(elapsed * 0.1)}</p>
              <p className="text-[11px] text-slate-500">kcal*</p>
            </div>
          </div>
          <p className="text-center text-[10px] text-slate-600">*Estimación orientativa. Ajustaremos más adelante con tu peso y esfuerzo.</p>

          <div>
            <p className="mb-1.5 text-xs font-medium text-slate-400">¿Qué dificultad tuvo?</p>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((d) => (
                <button key={d} onClick={() => setForm((f) => ({ ...f, difficulty: d }))} className={clsx('flex-1 rounded-xl border py-2 text-sm font-bold transition-all', form.difficulty === d ? 'border-brand-500 bg-brand-500/15 text-brand-300' : 'border-slate-800 text-slate-400 hover:border-slate-700')}>
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-slate-400">Percepción del esfuerzo</p>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(RATING_LABELS).map(([k, v]) => (
                <button key={k} onClick={() => setForm((f) => ({ ...f, rating: k }))} className={clsx('rounded-full px-3 py-1.5 text-xs font-medium transition-all', form.rating === k ? 'bg-brand-500 text-slate-950' : 'bg-slate-800/70 text-slate-300')}>
                  {v}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-800 px-4 py-3">
            <input type="checkbox" checked={form.painReported} onChange={(e) => setForm((f) => ({ ...f, painReported: e.target.checked }))} className="h-4 w-4 accent-brand-500" />
            <span className="text-sm text-slate-300">Sentí dolor durante el entrenamiento</span>
          </label>

          {form.painReported && (
            <Input label="¿Dónde y cómo? (opcional)" placeholder="Ej. molestia en rodilla al hacer sentadillas" value={form.painNotes} onChange={(e) => setForm((f) => ({ ...f, painNotes: e.target.value }))} />
          )}
          <Input label="Comentarios (opcional)" placeholder="Notas sobre la sesión" value={form.comments} onChange={(e) => setForm((f) => ({ ...f, comments: e.target.value }))} />

          {error && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setFinishOpen(false)} disabled={saving}>Volver</Button>
            <Button className="flex-1" onClick={finish} loading={saving}>
              <Check className="h-4 w-4" /> Guardar sesión
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
