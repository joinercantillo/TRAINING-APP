import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarHeart, Ruler, GraduationCap, Target, MapPin, Dumbbell, HeartPulse, PartyPopper,
  ChevronLeft, ChevronRight, Check, AlertTriangle,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { Button, Card, Input, Select, clsx } from '../components/ui';
import { GOALS, HEALTH_CONDITIONS, HEALTH_CONDITION_LABELS, HOME_EQUIPMENT, GYM_EQUIPMENT, LEVEL_LABELS, SEX_LABELS } from '../lib/format';

const steps = [
  { id: 'basic', title: 'Datos básicos', icon: CalendarHeart },
  { id: 'measures', title: 'Medidas', icon: Ruler },
  { id: 'level', title: 'Tu nivel', icon: GraduationCap },
  { id: 'goal', title: 'Tu objetivo', icon: Target },
  { id: 'schedule', title: 'Entrenamiento', icon: MapPin },
  { id: 'equipment', title: 'Equipamiento', icon: Dumbbell },
  { id: 'health', title: 'Salud', icon: HeartPulse },
  { id: 'done', title: '¡Listo!', icon: PartyPopper },
];

interface OnboardData {
  birthDate: string;
  sex: string;
  heightCm: number;
  weightKg: number;
  experienceLevel: string;
  goal: string;
  place: 'home' | 'gym';
  daysPerWeek: number;
  minutesPerSession: number;
  lowImpact: boolean;
  units: 'metric' | 'imperial';
  equipment: string[];
  conditions: { conditionKey: string; details?: string }[];
  notes?: string;
}

const empty: OnboardData = {
  birthDate: '',
  sex: 'male',
  heightCm: 170,
  weightKg: 70,
  experienceLevel: 'beginner',
  goal: 'general',
  place: 'home',
  daysPerWeek: 3,
  minutesPerSession: 45,
  lowImpact: false,
  units: 'metric',
  equipment: ['none'],
  conditions: [],
};

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<OnboardData>(empty);
  const [place, setPlace] = useState<'home' | 'gym'>('home');
  const [warnings, setWarnings] = useState<{ condition: string; warning: string }[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof OnboardData, v: unknown) => setData((d) => ({ ...d, [k]: v }));

  const canNext = (): boolean => {
    if (steps[step].id === 'basic') return !!data.birthDate;
    if (steps[step].id === 'measures') return data.heightCm > 0 && data.weightKg > 0;
    return true;
  };

  const next = () => canNext() && setStep((s) => Math.min(s + 1, steps.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await api<{ warnings: { condition: string; warning: string }[] }>('/profile/onboard', {
        method: 'POST',
        body: data,
      });
      setWarnings(res.warnings ?? []);
      if ((res.warnings ?? []).length > 0) {
        setStep(steps.length - 1);
        setSubmitting(false);
        return;
      }
      navigate('/dashboard');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Error al guardar tus datos');
      setSubmitting(false);
    }
  };

  const toggleIn = (list: string[], item: string): string[] => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  const equipList = place === 'home' ? HOME_EQUIPMENT : GYM_EQUIPMENT;

  const Step = steps[step].id;

  return (
    <div className="flex min-h-screen flex-col bg-slate-950">
      <div className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        {/* Progress */}
        <div className="mb-8">
          <div className="mb-3 flex items-center justify-between">
            <h1 className="text-lg font-bold text-slate-100">{steps[step].title}</h1>
            <span className="text-xs font-medium text-slate-500">Paso {step + 1} de {steps.length}</span>
          </div>
          <div className="flex gap-1.5">
            {steps.map((s, i) => (
              <div key={s.id} className={clsx('h-1.5 flex-1 rounded-full transition-all', i < step ? 'bg-brand-500' : i === step ? 'bg-brand-400/70' : 'bg-slate-800')} />
            ))}
          </div>
        </div>

        <Card className="p-6 sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              {Step === 'basic' && (
                <>
                  <Input label="Fecha de nacimiento" type="date" required value={data.birthDate} onChange={(e) => set('birthDate', e.target.value)} />
                  <Select label="Sexo biológico" value={data.sex} onChange={(e) => set('sex', e.target.value)}>
                    {Object.entries(SEX_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </Select>
                  <p className="rounded-xl bg-slate-800/50 px-3 py-2 text-xs text-slate-400">
                    Usamos estos datos para ajustar la generación de rutinas (p. ej. menores de 15 años sin cargas, adultos mayores con movimientos de bajo impacto).
                  </p>
                </>
              )}

              {Step === 'measures' && (
                <>
                  <Input label="Altura (cm)" type="number" min={60} max={250} value={data.heightCm} onChange={(e) => set('heightCm', Number(e.target.value))} />
                  <Input label="Peso actual (kg)" type="number" min={15} max={400} step={0.1} value={data.weightKg} onChange={(e) => set('weightKg', Number(e.target.value))} />
                  <p className="text-xs text-slate-600">Más adelante podrás registrar medidas corporales completas (cintura, pecho, etc.) con guías visuales.</p>
                </>
              )}

              {Step === 'level' && (
                <div className="space-y-3">
                  {(['beginner', 'intermediate', 'advanced'] as const).map((l) => (
                    <button
                      key={l}
                      onClick={() => set('experienceLevel', l)}
                      className={clsx(
                        'flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all',
                        data.experienceLevel === l ? 'border-brand-500/60 bg-brand-500/10' : 'border-slate-800 hover:border-slate-700'
                      )}
                    >
                      <span className={clsx('flex h-10 w-10 items-center justify-center rounded-xl text-lg', data.experienceLevel === l ? 'bg-brand-500 text-slate-950' : 'bg-slate-800 text-slate-400')}>
                        {l === 'beginner' ? '🌱' : l === 'intermediate' ? '💪' : '🔥'}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-100">{LEVEL_LABELS[l]}</p>
                        <p className="text-xs text-slate-500">
                          {l === 'beginner' ? 'Pocas o ninguna experiencia. Priorizamos técnica y seguridad.'
                            : l === 'intermediate' ? 'Entrenas de forma habitual desde hace meses.'
                            : 'Años de experiencia con técnica avanzada y progresión compleja.'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {Step === 'goal' && (
                <div className="grid grid-cols-2 gap-2.5">
                  {GOALS.map((g) => (
                    <button
                      key={g.value}
                      onClick={() => set('goal', g.value)}
                      className={clsx(
                        'rounded-2xl border px-4 py-3.5 text-sm font-medium transition-all',
                        data.goal === g.value ? 'border-brand-500/60 bg-brand-500/10 text-brand-300' : 'border-slate-800 text-slate-300 hover:border-slate-700'
                      )}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              )}

              {Step === 'schedule' && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button onClick={() => { set('place', 'home'); set('equipment', ['none']); setPlace('home'); }} className={clsx('rounded-2xl border p-4 text-center transition-all', data.place === 'home' ? 'border-brand-500/60 bg-brand-500/10' : 'border-slate-800')}>
                      <p className="text-xl">🏠</p>
                      <p className="mt-1 text-sm font-medium">En casa</p>
                    </button>
                    <button onClick={() => { set('place', 'gym'); set('equipment', []); setPlace('gym'); }} className={clsx('rounded-2xl border p-4 text-center transition-all', data.place === 'gym' ? 'border-brand-500/60 bg-brand-500/10' : 'border-slate-800')}>
                      <p className="text-xl">🏋️</p>
                      <p className="mt-1 text-sm font-medium">En el gimnasio</p>
                    </button>
                  </div>
                  <Select label="Días por semana" value={data.daysPerWeek} onChange={(e) => set('daysPerWeek', Number(e.target.value))}>
                    {[1, 2, 3, 4, 5, 6, 7].map((d) => <option key={d} value={d}>{d} día{d > 1 ? 's' : ''}</option>)}
                  </Select>
                  <Select label="Minutos por sesión" value={data.minutesPerSession} onChange={(e) => set('minutesPerSession', Number(e.target.value))}>
                    {[15, 20, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} min</option>)}
                  </Select>
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-800 px-4 py-3">
                    <input type="checkbox" checked={data.lowImpact} onChange={(e) => set('lowImpact', e.target.checked)} className="h-4 w-4 accent-brand-500" />
                    <span className="text-sm text-slate-300">Prefiero ejercicios de bajo impacto</span>
                  </label>
                </>
              )}

              {Step === 'equipment' && (
                <div className="grid grid-cols-2 gap-2.5">
                  {equipList.map((e) => {
                    const active = data.equipment.includes(e.code);
                    return (
                      <button
                        key={e.code}
                        onClick={() => set('equipment', toggleIn(data.equipment, e.code))}
                        className={clsx('flex items-center gap-2 rounded-xl border px-3.5 py-3 text-sm transition-all', active ? 'border-brand-500/60 bg-brand-500/10 text-brand-300' : 'border-slate-800 text-slate-300')}
                      >
                        {active && <Check className="h-4 w-4 shrink-0" />}
                        {e.name}
                      </button>
                    );
                  })}
                </div>
              )}

              {Step === 'health' && (
                <>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {HEALTH_CONDITIONS.map((c) => {
                      const idx = data.conditions.findIndex((x) => x.conditionKey === c.value);
                      const active = idx >= 0;
                      return (
                        <button
                          key={c.value}
                          onClick={() => set('conditions', active ? data.conditions.filter((_, i) => i !== idx) : [...data.conditions, { conditionKey: c.value }])}
                          className={clsx('flex items-center gap-2 rounded-xl border px-3.5 py-3 text-left text-sm transition-all', active ? 'border-amber-500/50 bg-amber-500/10 text-amber-200' : 'border-slate-800 text-slate-300 hover:border-slate-700')}
                        >
                          {active && <Check className="h-4 w-4 shrink-0 text-amber-400" />}
                          {c.label}
                        </button>
                      );
                    })}
                  </div>
                  {data.conditions.length > 0 && (
                    <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                      <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />
                      Los ejercicios con riesgo serán excluidos de tus rutinas automáticamente.
                    </p>
                  )}
                </>
              )}

              {Step === 'done' && (
                <div className="py-4 text-center">
                  <p className="text-5xl">🎉</p>
                  <h2 className="mt-4 text-xl font-bold text-slate-100">
                    {warnings.length > 0 ? 'Tu perfil está listo' : '¡Tu perfil está listo!'}
                  </h2>
                  <p className="mt-2 text-sm text-slate-400">
                    {warnings.length > 0
                      ? 'Revisa las advertencias de salud antes de empezar.'
                      : 'Ahora podremos generar rutinas adaptadas a ti en segundos.'}
                  </p>
                  {warnings.length > 0 && (
                    <div className="mt-4 space-y-2 text-left">
                      {warnings.map((w) => (
                        <p key={w.condition} className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                          <strong>{HEALTH_CONDITION_LABELS[w.condition] ?? w.condition}:</strong> {w.warning}
                        </p>
                      ))}
                    </div>
                  )}
                  <div className="mt-6 flex justify-center gap-3">
                    {warnings.length === 0 ? (
                      <Button size="lg" onClick={() => navigate('/dashboard')}>
                        Ir al inicio <ChevronRight className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button size="lg" onClick={() => navigate('/dashboard')}>
                        Entendido, continuar
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </Card>

        {error && <p className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

        {Step !== 'done' && (
          <div className="mt-6 flex items-center justify-between">
            <Button variant="ghost" onClick={back} disabled={step === 0}>
              <ChevronLeft className="h-4 w-4" /> Atrás
            </Button>
            {step < steps.length - 1 ? (
              <Button onClick={next} disabled={!canNext()}>
                Continuar <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={submit} loading={submitting} disabled={!data.birthDate}>
                {submitting ? 'Guardando…' : 'Finalizar'}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
