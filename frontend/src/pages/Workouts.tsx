import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Trash2, Dumbbell, Star, Play, Info, X } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { GenerateResponse, WorkoutPlan } from '../lib/types';
import { Badge, Button, Card, CardHeader, EmptyState, Modal, PageTitle, Select, Spinner, clsx } from '../components/ui';
import { CONFIDENCE_LABELS, EQUIPMENT_LABELS, GOALS, GOAL_LABELS, LEVEL_LABELS, MODE_LABELS, fmtDate } from '../lib/format';
import { ExerciseAnimation } from '../components/ExerciseAnimation';

const WEIGHT_EQUIPMENT = new Set(['dumbbells', 'barbell', 'kettlebell']);
const MACHINE_EQUIPMENT = new Set(['machine', 'cable', 'leg_press', 'stationary_bike', 'treadmill', 'elliptical', 'rower']);

interface EquipOption {
  code: string;
  name: string;
}

export default function Workouts() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [form, setForm] = useState({ timeMinutes: 30, mode: 'full' as 'full' | 'quick' | 'no-idea', goal: '' });
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<GenerateResponse | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [equipOptions, setEquipOptions] = useState<EquipOption[]>([]);
  const [mineEquip, setMineEquip] = useState<string[]>([]);
  const [equipment, setEquipment] = useState<string[]>([]);
  const [equipLoaded, setEquipLoaded] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setPlans(await api<WorkoutPlan[]>('/workouts'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openGenerate = useCallback(async () => {
    setError(null);
    setEquipLoaded(false);
    setGenerateOpen(true);
    try {
      const [opts, mine] = await Promise.all([
        api<{ home: EquipOption[]; gym: EquipOption[] }>('/equipment/options'),
        api<string[]>('/equipment/mine'),
      ]);
      setEquipOptions([...opts.home, ...opts.gym]);
      setMineEquip(mine);
      setEquipment(mine);
      setEquipLoaded(true);
    } catch {
      setEquipLoaded(true);
      setEquipment([]);
    }
  }, []);

  const applyPreset = (preset: 'bodyweight' | 'no-weights' | 'no-machines' | 'all') => {
    if (preset === 'bodyweight') {
      setEquipment(['none']);
    } else if (preset === 'no-weights') {
      setEquipment(mineEquip.filter((c) => !WEIGHT_EQUIPMENT.has(c)));
    } else if (preset === 'no-machines') {
      setEquipment(mineEquip.filter((c) => !MACHINE_EQUIPMENT.has(c)));
    } else {
      setEquipment(mineEquip);
    }
  };

  const toggleEquip = (code: string) => {
    setEquipment((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  };

  const generate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await api<GenerateResponse>('/workouts/generate', {
        method: 'POST',
        body: {
          timeMinutes: form.timeMinutes,
          mode: form.mode,
          ...(form.goal ? { goal: form.goal } : {}),
          ...(equipLoaded ? { equipment } : {}),
        },
      });
      setDetail(res);
      setDetailOpen(true);
      setGenerateOpen(false);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Error al generar la rutina');
    } finally {
      setGenerating(false);
    }
  };

  const remove = async (id: string) => {
    await api(`/workouts/${id}`, { method: 'DELETE' });
    await load();
  };

  const setCurrent = async (id: string) => {
    await api(`/workouts/${id}/current`, { method: 'PUT' });
    await load();
  };

  return (
    <div className="space-y-6">
      <PageTitle
        title="Rutinas"
        subtitle="Rutinas personalizadas según tu objetivo, nivel y disponibilidad."
        action={
          <Button onClick={() => openGenerate()}>
            <Plus className="h-4 w-4" /> Generar rutina
          </Button>
        }
      />

      {error && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center"><Spinner size="lg" /></div>
      ) : plans.length === 0 ? (
        <EmptyState
          icon={<Dumbbell className="h-6 w-6" />}
          title="Sin rutinas todavía"
          subtitle="Genera tu primera rutina adaptada a ti en segundos."
          action={<Button onClick={() => openGenerate()}><Plus className="h-4 w-4" /> Generar ahora</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {plans.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Card className={clsx('group p-5 transition-all hover:border-brand-500/40', p.isCurrent && 'border-brand-500/50')}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {p.isCurrent && <Star className="h-4 w-4 fill-brand-400 text-brand-400" />}
                      <h3 className="font-bold text-slate-50">{p.name}</h3>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{GOAL_LABELS[p.objective] ?? p.objective} · {fmtDate(p.createdAt)}</p>
                  </div>
                  <Badge color={p.confidence >= 0.8 ? 'primary' : p.confidence >= 0.5 ? 'warning' : 'danger'}>
                    {CONFIDENCE_LABELS[p.confidence >= 0.8 ? 'Alta' : p.confidence >= 0.5 ? 'Media' : 'Baja']}
                  </Badge>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge color="info">{p.durationMinutes} min</Badge>
                  <Badge>{LEVEL_LABELS[p.level] ?? p.level}</Badge>
                  <Badge>{MODE_LABELS[p.mode] ?? p.mode}</Badge>
                  <Badge>{p.exercises.length} ejercicios</Badge>
                </div>

                <div className="mt-4 flex gap-2">
                  <Button size="sm" onClick={() => navigate(`/train/${p.id}`)} className="flex-1">
                    <Play className="h-3.5 w-3.5" /> Entrenar
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => navigate(`/workouts/${p.id}`)}>
                    <Info className="h-3.5 w-3.5" /> Detalle
                  </Button>
                  {!p.isCurrent && (
                    <Button size="sm" variant="outline" onClick={() => setCurrent(p.id)}>Fijar</Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => remove(p.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Generate modal */}
      <Modal open={generateOpen} onClose={() => setGenerateOpen(false)} title="Generar rutina personalizada">
        <div className="space-y-4">
          <Select label="Duración" value={form.timeMinutes} onChange={(e) => setForm((f) => ({ ...f, timeMinutes: Number(e.target.value) }))}>
            {[15, 20, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} minutos</option>)}
          </Select>
          <Select label="Modo" value={form.mode} onChange={(e) => setForm((f) => ({ ...f, mode: e.target.value as 'full' | 'quick' | 'no-idea' }))}>
            <option value="full">Completa (todos los bloques)</option>
            <option value="quick">Rápida (esencial, menos ejercicios)</option>
            <option value="no-idea">No sé qué hacer (varía patrones)</option>
          </Select>
          <Select label="Objetivo (opcional, usa tu perfil si está vacío)" value={form.goal} onChange={(e) => setForm((f) => ({ ...f, goal: e.target.value }))}>
            <option value="">Mi objetivo de perfil</option>
            {GOALS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </Select>

          <div>
            <p className="mb-2 text-xs font-medium text-slate-400">Equipamiento para esta rutina</p>
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              <PresetChip active={equipment.length === 1 && equipment[0] === 'none'} onClick={() => applyPreset('bodyweight')}>
                Solo peso corporal
              </PresetChip>
              <PresetChip active={equipment.length > 0 && equipment.length === mineEquip.filter((c) => !WEIGHT_EQUIPMENT.has(c)).length && !equipment.some((c) => WEIGHT_EQUIPMENT.has(c))} onClick={() => applyPreset('no-weights')}>
                Sin pesas
              </PresetChip>
              <PresetChip active={equipment.length > 0 && !equipment.some((c) => MACHINE_EQUIPMENT.has(c)) && mineEquip.some((c) => MACHINE_EQUIPMENT.has(c))} onClick={() => applyPreset('no-machines')}>
                Sin máquinas
              </PresetChip>
              <PresetChip active={equipment.length === mineEquip.length && mineEquip.length > 0 && equipment.every((c) => mineEquip.includes(c))} onClick={() => applyPreset('all')}>
                Todo mi equipamiento
              </PresetChip>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {equipOptions.map((o) => {
                const on = equipment.includes(o.code);
                return (
                  <button
                    key={o.code}
                    onClick={() => toggleEquip(o.code)}
                    className={clsx(
                      'flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-medium transition-all',
                      on ? 'border-brand-500 bg-brand-500/15 text-brand-300' : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-600'
                    )}
                  >
                    {on && <X className="h-3 w-3" />}
                    {EQUIPMENT_LABELS[o.code] ?? o.name}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Los ejercicios de peso corporal se incluyen siempre. Sin pesas ni máquinas solo se usarán movimientos con tu propio peso.
            </p>
          </div>

          <p className="text-xs text-slate-600">La rutina respeta tus condiciones de salud, nivel y el equipamiento seleccionado.</p>
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setGenerateOpen(false)}>Cancelar</Button>
            <Button className="flex-1" onClick={generate} loading={generating}>
              {generating ? 'Generando…' : 'Generar'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Generated detail */}
      <Modal open={detailOpen} onClose={() => setDetailOpen(false)} title="Rutina generada" wide>
        {detail && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-brand-500/10 p-4">
              <p className="font-bold text-slate-50">{detail.plan.name}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge color="primary">Confianza {detail.meta.confidenceLabel}</Badge>
                <Badge color="info">{detail.plan.durationMinutes} min</Badge>
                <Badge>{detail.plan.exercises.length} ejercicios</Badge>
              </div>
              {detail.meta.warmupNote && <p className="mt-2 text-xs text-slate-400">{detail.meta.warmupNote}</p>}
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-400">¿Por qué esta rutina?</p>
              <ul className="space-y-1.5">
                {detail.meta.confidenceReasons.map((r) => (
                  <li key={r} className="flex items-start gap-2 text-sm text-slate-300">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />{r}
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-400">Ejercicios</p>
              {detail.plan.exercises.slice(0, 8).map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-950/50 px-3 py-2 text-sm">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <ExerciseAnimation exercise={e.exercise} size="sm" />
                    <span className="truncate text-slate-200">{e.exercise.name}</span>
                  </div>
                  <span className="shrink-0 text-xs text-slate-500">{e.sets}×{e.reps}</span>
                </div>
              ))}
              {detail.plan.exercises.length > 8 && <p className="text-xs text-slate-600">+{detail.plan.exercises.length - 8} más en la rutina</p>}
            </div>
            <div className="flex gap-3">
              <Button variant="ghost" className="flex-1" onClick={() => setDetailOpen(false)}>Cerrar</Button>
              <Button className="flex-1" onClick={() => { setDetailOpen(false); navigate(`/train/${detail.plan.id}`); }}>
                <Play className="h-4 w-4" /> Empezar
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function PresetChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        'rounded-full px-3 py-1.5 text-xs font-semibold transition-all',
        active ? 'bg-brand-500 text-slate-950' : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
      )}
    >
      {children}
    </button>
  );
}
