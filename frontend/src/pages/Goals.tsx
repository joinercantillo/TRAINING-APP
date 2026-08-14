import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, Target, CheckCircle2 } from 'lucide-react';
import { api } from '../lib/api';
import type { Goal } from '../lib/types';
import { Badge, Button, Card, CardHeader, EmptyState, Input, Modal, PageTitle, ProgressBar, Select, Spinner, clsx } from '../components/ui';
import { GOALS, GOAL_LABELS, fmtDate, fmtKg } from '../lib/format';

export default function Goals() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ type: 'lose_fat', metricKey: 'weight', startValue: '', targetValue: '', targetDate: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setGoals(await api<Goal[]>('/goals'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = async () => {
    setSaving(true);
    setError(null);
    try {
      await api('/goals', {
        method: 'POST',
        body: {
          type: form.type,
          metricKey: form.metricKey,
          ...(form.startValue ? { startValue: Number(form.startValue) } : {}),
          ...(form.targetValue ? { targetValue: Number(form.targetValue) } : {}),
          ...(form.targetDate ? { targetDate: new Date(form.targetDate).toISOString() } : {}),
        },
      });
      setOpen(false);
      setForm({ type: 'lose_fat', metricKey: 'weight', startValue: '', targetValue: '', targetDate: '' });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al crear objetivo');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (g: Goal, status: 'achieved' | 'abandoned') => {
    await api(`/goals/${g.id}`, { method: 'PUT', body: { status } });
    await load();
  };

  const remove = async (id: string) => {
    await api(`/goals/${id}`, { method: 'DELETE' });
    await load();
  };

  const active = goals.filter((g) => g.status === 'active');
  const others = goals.filter((g) => g.status !== 'active');

  if (loading) {
    return <div className="flex min-h-[50vh] items-center justify-center"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-6">
      <PageTitle
        title="Objetivos"
        subtitle="Define metas medibles para seguir tu progreso."
        action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Nuevo objetivo</Button>}
      />

      {active.length === 0 && (
        <EmptyState icon={<Target className="h-6 w-6" />} title="Sin objetivos activos" subtitle="Crea un objetivo con peso o medida meta." action={<Button onClick={() => setOpen(true)}>Crear objetivo</Button>} />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {active.map((g, i) => (
          <motion.div key={g.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-50">{GOAL_LABELS[g.type] ?? g.type}</h3>
                <Badge color="primary">Activo</Badge>
              </div>
              {g.targetValue != null && (
                <div className="mt-3">
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="text-slate-400">
                      {g.startValue != null ? fmtKg(g.startValue) : '—'} → {fmtKg(g.targetValue)}
                    </span>
                    <span className="font-bold text-brand-400">{g.progress?.percent != null ? `${g.progress.percent}%` : '—'}</span>
                  </div>
                  <ProgressBar value={g.progress?.percent ?? 0} />
                  {g.progress?.current != null && (
                    <p className="mt-1.5 text-xs text-slate-500">Actual: {fmtKg(g.progress.current)}</p>
                  )}
                </div>
              )}
              {g.targetDate && <p className="mt-2 text-xs text-slate-500">Fecha meta: {fmtDate(g.targetDate)}</p>}
              <div className="mt-4 flex gap-2">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => updateStatus(g, 'achieved')}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Logrado
                </Button>
                <Button size="sm" variant="ghost" onClick={() => remove(g.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {others.length > 0 && (
        <Card>
          <CardHeader title="Historial de objetivos" />
          <div className="space-y-1.5 p-4 pt-2">
            {others.map((g) => (
              <div key={g.id} className="flex items-center justify-between rounded-xl bg-slate-950/40 px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <span className={clsx('h-2 w-2 rounded-full', g.status === 'achieved' ? 'bg-brand-400' : 'bg-slate-600')} />
                  <span className="text-sm text-slate-300">{GOAL_LABELS[g.type] ?? g.type}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge>{g.status === 'achieved' ? 'Logrado' : 'Abandonado'}</Badge>
                  <button onClick={() => remove(g.id)} className="p-1.5 text-slate-600 hover:text-rose-400">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Nuevo objetivo">
        <div className="space-y-4">
          <Select label="Tipo de objetivo" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value, metricKey: e.target.value === 'lose_fat' || e.target.value === 'gain_muscle' || e.target.value === 'gain_strength' ? 'weight' : 'waist' }))}>
            {GOALS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Valor inicial" type="number" step="0.1" placeholder="Ej. 82" value={form.startValue} onChange={(e) => setForm((f) => ({ ...f, startValue: e.target.value }))} />
            <Input label="Valor meta" type="number" step="0.1" placeholder="Ej. 75" value={form.targetValue} onChange={(e) => setForm((f) => ({ ...f, targetValue: e.target.value }))} />
          </div>
          <Input label="Fecha meta (opcional)" type="date" value={form.targetDate} onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))} />
          <p className="text-xs text-slate-600">El progreso se calcula con tus registros de {form.metricKey}.</p>
          {error && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button className="flex-1" onClick={create} loading={saving}>Crear</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
