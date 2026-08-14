import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api } from '../lib/api';
import type { WeightRecord, WeightStats } from '../lib/types';
import { Button, Card, CardHeader, EmptyState, Input, Modal, PageTitle, Spinner } from '../components/ui';
import { fmtDate, fmtKg } from '../lib/format';

export default function Weight() {
  const [records, setRecords] = useState<WeightRecord[]>([]);
  const [stats, setStats] = useState<WeightStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ weightKg: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, s] = await Promise.all([api<WeightRecord[]>('/weight'), api<WeightStats>('/weight/stats')]);
      setRecords(r);
      setStats(s);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const add = async () => {
    const w = Number(form.weightKg);
    if (!w) return;
    setSaving(true);
    setError(null);
    try {
      await api('/weight', { method: 'POST', body: { weightKg: w, notes: form.notes || undefined } });
      setOpen(false);
      setForm({ weightKg: '', notes: '' });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    await api(`/weight/${id}`, { method: 'DELETE' });
    await load();
  };

  const series = records.map((r) => ({ date: new Date(r.recordedAt).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }), value: r.weightKg }));

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-brand-400">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageTitle
        title="Control de peso"
        subtitle="Un registro diario te da una tendencia más fiable que el peso puntual."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Registrar peso
          </Button>
        }
      />

      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <WStat label="Actual" value={fmtKg(stats.currentKg)} />
          <WStat label="Cambio total" value={`${stats.changeTotalKg >= 0 ? '+' : ''}${stats.changeTotalKg} kg`} color={stats.changeTotalKg <= 0 ? 'text-brand-400' : 'text-rose-400'} />
          <WStat label="Última semana" value={stats.changeWeekKg != null ? `${stats.changeWeekKg >= 0 ? '+' : ''}${stats.changeWeekKg} kg` : '—'} color={(stats.changeWeekKg ?? 0) <= 0 ? 'text-brand-400' : 'text-rose-400'} />
          <WStat label="Último mes" value={stats.changeMonthKg != null ? `${stats.changeMonthKg >= 0 ? '+' : ''}${stats.changeMonthKg} kg` : '—'} color={(stats.changeMonthKg ?? 0) <= 0 ? 'text-brand-400' : 'text-rose-400'} />
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Tendencia" subtitle={stats?.trendKg != null ? `Media: ${stats.trendKg} kg` : undefined} />
          <div className="p-4">
            {series.length >= 2 ? (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={series}>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, fontSize: 12 }} labelStyle={{ color: '#94a3b8' }} formatter={(v) => [fmtKg(Number(v)), 'Peso']} />
                  <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={<TrendingUp className="h-6 w-6" />} title="Registra tu peso al menos 2 veces" subtitle="La tendencia aparece con más datos." />
            )}
          </div>
        </Card>

        <div className="space-y-5 lg:col-span-2">
          {stats && (
            <Card className="border-sky-500/20 bg-sky-500/5">
              <div className="p-5">
                <p className="text-xs font-medium text-sky-400">Nota importante</p>
                <p className="mt-2 text-sm text-slate-300">{stats.dailyFluctuationNote}</p>
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Historial" />
            <div className="max-h-[320px] space-y-1.5 overflow-y-auto p-4 pt-2">
              {[...records].reverse().map((r) => (
                <div key={r.id} className="group flex items-center justify-between rounded-xl bg-slate-950/50 px-3.5 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-100">{fmtKg(r.weightKg)}</p>
                    <p className="text-[11px] text-slate-500">{fmtDate(r.recordedAt)}{r.notes ? ` · ${r.notes}` : ''}</p>
                  </div>
                  <button onClick={() => remove(r.id)} className="rounded-lg p-1.5 text-slate-600 opacity-0 transition-all hover:bg-rose-500/10 hover:text-rose-400 group-hover:opacity-100">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {records.length === 0 && <p className="py-6 text-center text-sm text-slate-600">Sin registros</p>}
            </div>
          </Card>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Registrar peso">
        <div className="space-y-4">
          <Input label="Peso (kg)" type="number" step="0.1" placeholder="Ej. 82.5" value={form.weightKg} onChange={(e) => setForm((f) => ({ ...f, weightKg: e.target.value }))} />
          <Input label="Notas (opcional)" placeholder="Ej. en ayunas" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
          {error && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button className="flex-1" onClick={add} loading={saving}>Guardar</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function WStat({ label, value, color }: { label: string; value: string; color?: string }) {
  const icon = value.startsWith('+') ? <TrendingUp className="h-4 w-4" /> : value.startsWith('-') ? <TrendingDown className="h-4 w-4" /> : <Minus className="h-4 w-4" />;
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="p-4">
        <p className="text-xs text-slate-500">{label}</p>
        <p className={`mt-1.5 flex items-center gap-1.5 text-lg font-bold text-slate-50 ${color ?? ''}`}>
          {icon}
          {value}
        </p>
      </Card>
    </motion.div>
  );
}
