import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Flame, Scale, Target, Dumbbell, CalendarCheck, BellRing, ArrowRight, TrendingUp, Trophy, Activity, Ruler, Lightbulb } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import { useAuth } from '../lib/auth';
import { useDashboard, useWeightSeries } from '../lib/hooks';
import { Avatar, toBodyData, useAvatarState } from '../components/Avatar';
import { Badge, Card, CardHeader, ProgressBar, Spinner, clsx } from '../components/ui';
import { BMI_LABELS, GOAL_LABELS, LEVEL_LABELS, fmtDate, fmtKg, round } from '../lib/format';
import { EmptyState } from '../components/ui';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useDashboard();

  const firstName = user?.name?.split(' ')[0] ?? '';

  const body = useMemo(
    () =>
      toBodyData({
        heightCm: data?.profile?.heightCm,
        weightKg: data?.weight.current ?? data?.profile?.weightKg,
        gender: data?.profile?.sex as 'male' | 'female' | undefined,
      }),
    [data]
  );
  const bmiValue = data?.weight.current && data?.profile?.heightCm ? round(data.weight.current / ((data.profile.heightCm / 100) ** 2), 1) : null;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Buenos días' : hour < 20 ? 'Buenas tardes' : 'Buenas noches';

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-brand-400">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <EmptyState
        icon={<Activity className="h-6 w-6" />}
        title="No pudimos cargar tu resumen"
        subtitle={error ?? undefined}
        action={<button onClick={reload} className="text-sm font-medium text-brand-400">Reintentar</button>}
      />
    );
  }

  const weightChange = data.weight.change;
  const changeColor = weightChange == null ? 'text-slate-500' : weightChange <= 0 ? 'text-brand-400' : 'text-rose-400';

  const TIPS = [
    'Hidrátate durante el día y descansa bien entre series.',
    'Registra tu peso cada mañana para ver tu progreso real.',
    'La constancia vale más que la intensidad: cumple tus días de entrenamiento.',
    'Duerme 7-8 horas para una mejor recuperación.',
    'No olvides calentar antes de cada rutina.',
  ];
  const tip = TIPS[new Date().getDate() % TIPS.length];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50">
            {greeting}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">Este es tu estado de hoy. Mantente constante.</p>
        </div>
        <Link to="/workouts" className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-brand-500/20 transition-all hover:bg-brand-400 active:scale-[0.98]">
          <Dumbbell className="h-4 w-4" /> Entrenar hoy
        </Link>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <QuickAction to="/workouts" icon={<Dumbbell className="h-4 w-4" />} label="Mis rutinas" highlight />
        <QuickAction to="/weight" icon={<Scale className="h-4 w-4" />} label="Registrar peso" />
        <QuickAction to="/measurements" icon={<Ruler className="h-4 w-4" />} label="Mis medidas" />
        <QuickAction to="/evolution" icon={<TrendingUp className="h-4 w-4" />} label="Evolución" />
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={<Scale className="h-4 w-4" />} label="Peso actual" value={data.weight.current ? fmtKg(data.weight.current) : '—'} sub={<span className={changeColor}>{weightChange == null ? 'Sin historial' : `${weightChange >= 0 ? '+' : ''}${weightChange} kg total`}</span>} />
        <StatCard icon={<TrendingUp className="h-4 w-4" />} label="IMC" value={bmiValue != null ? String(bmiValue) : '—'} sub={bmiValue != null ? BMI_LABELS[bmiCategory(bmiValue)] ?? bmiCategory(bmiValue) : 'Registra tu peso'} />
        <StatCard icon={<Trophy className="h-4 w-4" />} label="Racha" value={`${data.workouts.streak} día${data.workouts.streak === 1 ? '' : 's'}`} sub={<span className="text-brand-400"><Flame className="mr-0.5 inline h-3 w-3" /> {data.workouts.completed} completados</span>} />
        <StatCard icon={<CalendarCheck className="h-4 w-4" />} label="Esta semana" value={`${data.workouts.thisWeek} de ${data.profile?.daysPerWeek ?? 3}`} sub={`${data.workouts.totalMinutes} min totales`} />
      </div>

      {/* Next workout */}
      {data.nextWorkout ? (
        <Card className="overflow-hidden">
          <CardHeader title="Próxima rutina" subtitle={data.nextWorkout.objective} />
          <div className="p-5 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-lg font-bold text-slate-50">{data.nextWorkout.name}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge color="primary">{GOAL_LABELS[data.profile?.goal ?? ''] ?? data.nextWorkout.objective}</Badge>
                  <Badge>{LEVEL_LABELS[data.nextWorkout.level] ?? data.nextWorkout.level}</Badge>
                  <Badge color="info">{data.nextWorkout.durationMinutes} min</Badge>
                  <Badge color="warning">{data.nextWorkout.exercises.length} ejercicios</Badge>
                </div>
              </div>
              <Link
                to={`/train/${data.nextWorkout.id}`}
                className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-all hover:bg-brand-400"
              >
                Empezar <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {data.nextWorkout.exercises.slice(0, 6).map((e) => (
                <div key={e.id} className="flex items-center gap-2 text-sm text-slate-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                  <span className="truncate">{e.exercise.name}</span>
                  <span className="ml-auto text-xs text-slate-600">{e.sets}×{e.reps}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="p-5">
            <EmptyState
              icon={<Dumbbell className="h-6 w-6" />}
              title="Aún no tienes rutina"
              subtitle="Genera una rutina personalizada adaptada a tu objetivo y disponibilidad."
              action={
                <Link to="/workouts" className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-slate-950">
                  Generar mi rutina
                </Link>
              }
            />
          </div>
        </Card>
      )}

      {/* Weight + body */}
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Card>
            <CardHeader title="Peso" subtitle="Últimos 30 días" action={<Link to="/weight" className="text-xs font-medium text-brand-400">Registrar</Link>} />
            <div className="p-3 pt-2">
              <WeightMini />
            </div>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="h-full p-5">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100">Tu silueta</h3>
              <Badge color="info">{LEVEL_LABELS[data.profile?.experienceLevel ?? ''] ?? 'Sin nivel'}</Badge>
            </div>
            <div className="relative mx-auto max-w-[200px]">
              <Avatar size="lg" body={body} />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-950/60 p-2">
                <p className="text-xs text-slate-500">Altura</p>
                <p className="text-sm font-semibold text-slate-200">{data.profile?.heightCm ? `${data.profile.heightCm} cm` : '—'}</p>
              </div>
              <div className="rounded-xl bg-slate-950/60 p-2">
                <p className="text-xs text-slate-500">Peso</p>
                <p className="text-sm font-semibold text-slate-200">{data.weight.current ? fmtKg(data.weight.current) : '—'}</p>
              </div>
              <div className="rounded-xl bg-slate-950/60 p-2">
                <p className="text-xs text-slate-500">Cintura</p>
                <p className="text-sm font-semibold text-slate-200">{data.latestMeasures?.waist ? `${data.latestMeasures.waist.value} cm` : '—'}</p>
              </div>
            </div>
            <Link to="/body" className="mt-3 block text-center text-xs font-medium text-brand-400 hover:text-brand-300">
              Ver mi cuerpo →
            </Link>
          </Card>
        </div>
      </div>

      {/* Goals */}
      <Card>
        <CardHeader title="Tus objetivos" action={<Link to="/goals" className="text-xs font-medium text-brand-400">Ver todos</Link>} />
        <div className="space-y-4 p-5 pt-4">
          {data.goals.length === 0 && (
            <p className="text-sm text-slate-500">Aún no tienes objetivos. Añade uno desde <Link to="/goals" className="text-brand-400">Objetivos</Link>.</p>
          )}
          {data.goals.slice(0, 3).map((g) => (
            <div key={g.id}>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-200">{GOAL_LABELS[g.type] ?? g.type}</span>
                <span className="text-xs text-slate-500">{g.percent != null ? `${g.percent}%` : 'Sin datos'}</span>
              </div>
              <ProgressBar value={g.percent ?? 0} />
              {g.current != null && g.targetValue != null && (
                <p className="mt-1 text-xs text-slate-600">
                  {fmtKg(g.current)} → {fmtKg(g.targetValue)}
                </p>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Alerts */}
      {data.alerts.length > 0 && (
        <Card>
          <CardHeader title="Avisos" subtitle={`${data.unreadAlerts} sin leer`} action={<Link to="/settings" className="text-xs font-medium text-brand-400">Gestionar</Link>} />
          <div className="space-y-2 p-5 pt-4">
            {data.alerts.slice(0, 4).map((a) => (
              <div key={a.id} className="flex items-start gap-3 rounded-xl border border-slate-800/80 bg-slate-950/40 px-3.5 py-3">
                <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                <p className="text-sm text-slate-300">{a.message}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Daily tip */}
      <div className="flex items-start gap-3 rounded-2xl border border-brand-500/20 bg-brand-500/5 px-4 py-3">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
        <p className="text-sm text-slate-400">{tip}</p>
      </div>
    </div>
  );
}

function bmiCategory(bmi: number): string {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  return 'obese';
}

function QuickAction({ to, icon, label, highlight }: { to: string; icon: React.ReactNode; label: string; highlight?: boolean }) {
  return (
    <Link
      to={to}
      className={clsx(
        'flex items-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition-all active:scale-[0.98]',
        highlight ? 'border-brand-500/60 bg-brand-500/10 text-brand-300' : 'border-slate-800 bg-slate-950/40 text-slate-300 hover:border-slate-600'
      )}
    >
      {icon}
      <span className="truncate">{label}</span>
    </Link>
  );
}

function StatCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="p-4">
        <div className="flex items-center gap-2 text-slate-500">
          {icon}
          <span className="text-xs font-medium">{label}</span>
        </div>
        <p className="mt-2 text-xl font-bold text-slate-50">{value}</p>
        <div className={clsx('mt-0.5 text-xs', typeof sub === 'string' ? 'text-slate-500' : '')}>{sub}</div>
      </Card>
    </motion.div>
  );
}

function WeightMini() {
  const { data, loading } = useWeightSeries();
  if (loading || !data || data.length === 0) {
    return <div className="flex h-36 items-center justify-center text-xs text-slate-600">Registra tu peso para ver la tendencia</div>;
  }
  const points = data.slice(-30);
  return (
    <ResponsiveContainer width="100%" height={140}>
      <LineChart data={points.map((p) => ({ ...p, date: new Date(p.date).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }) }))}>
        <XAxis dataKey="date" hide />
        <YAxis hide domain={['auto', 'auto']} />
        <Tooltip
          contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, fontSize: 12 }}
          labelStyle={{ color: '#94a3b8' }}
          formatter={(v) => [fmtKg(Number(v)), 'Peso']}
        />
        <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2.5} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
