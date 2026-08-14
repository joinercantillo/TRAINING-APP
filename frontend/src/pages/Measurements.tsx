import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, BookOpen, Trash2, Ruler, Info } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api, ApiError } from '../lib/api';
import type { BodyMeasurement } from '../lib/types';
import { Badge, Button, Card, CardHeader, EmptyState, Input, Modal, PageTitle, Select, Spinner, clsx } from '../components/ui';
import { BODY_MEASURES, MEASURE_LABELS, fmtDate } from '../lib/format';

interface MeasureGuide {
  location: string;
  posture: string;
  tape: string;
  errors: string[];
  tip: string;
}

interface MetaMeasure {
  key: string;
  label: string;
  guide: MeasureGuide | null;
}

export default function Measurements() {
  const [searchParams] = useSearchParams();
  const [latest, setLatest] = useState<BodyMeasurement[] | null>(null);
  const [all, setAll] = useState<BodyMeasurement[]>([]);
  const [meta, setMeta] = useState<MetaMeasure[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<string>(searchParams.get('focus') ?? BODY_MEASURES[1].area);
  const [history, setHistory] = useState<BodyMeasurement[]>([]);
  const [histLoading, setHistLoading] = useState(false);
  const [guide, setGuide] = useState<MetaMeasure | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState<{ measureKey: string; value: string; unit: string; notes: string }>({
    measureKey: BODY_MEASURES[1].area,
    value: '',
    unit: 'cm',
    notes: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [l, m] = await Promise.all([api<BodyMeasurement[]>('/measurements/latest'), api<MetaMeasure[]>('/profile/meta')]);
      setLatest(l);
      setMeta(m);
      setAll((prev) => prev.length ? prev : l);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const loadHistory = useCallback(async (key: string) => {
    setHistLoading(true);
    try {
      const h = await api<BodyMeasurement[]>(`/measurements/history/${key}`);
      setHistory(h);
      setAll((prev) => {
        const others = prev.filter((p) => p.measureKey !== key);
        return [...others, ...h].sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
      });
    } finally {
      setHistLoading(false);
    }
  }, []);

  useEffect(() => { loadHistory(active); }, [active, loadHistory]);

  const latestMap = useMemo(() => {
    const map: Record<string, BodyMeasurement> = {};
    for (const m of latest ?? []) if (!(m.measureKey in map)) map[m.measureKey] = m;
    return map;
  }, [latest]);

  const current = latestMap[active];
  const series = useMemo(() => history.map((h) => ({ date: new Date(h.recordedAt).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }), value: h.value })), [history]);

  const addMeasurement = async () => {
    setError(null);
    const value = Number(form.value);
    if (!value) return setError('Introduce un valor válido');
    setSaving(true);
    try {
      await api('/measurements', { method: 'POST', body: { measureKey: form.measureKey, value, unit: form.unit, notes: form.notes || undefined } });
      setAddOpen(false);
      setForm((f) => ({ ...f, value: '', notes: '' }));
      await load();
      await loadHistory(form.measureKey);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    await api(`/measurements/${id}`, { method: 'DELETE' });
    await load();
    await loadHistory(active);
  };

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
        title="Medidas corporales"
        subtitle="Registra bajo las mismas condiciones para comparar correctamente."
        action={
          <Button onClick={() => { setForm((f) => ({ ...f, measureKey: active })); setAddOpen(true); }}>
            <Plus className="h-4 w-4" /> Nueva medida
          </Button>
        }
      />

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {BODY_MEASURES.map((m) => (
          <button
            key={m.area}
            onClick={() => setActive(m.area)}
            className={clsx(
              'flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition-all',
              active === m.area ? 'bg-brand-500 text-slate-950' : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
            )}
          >
            {m.label}
            {latestMap[m.area] && <span className={clsx('text-[10px]', active === m.area ? 'text-slate-800' : 'text-slate-500')}>{latestMap[m.area].value}{latestMap[m.area].unit === 'cm' ? 'cm' : ''}</span>}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title={MEASURE_LABELS[active] ?? active}
            subtitle={`${history.length} registros`}
            action={
              <button onClick={() => setGuide(meta.find((m) => m.key === active) ?? null)} className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-400 hover:bg-slate-800">
                <BookOpen className="h-3.5 w-3.5" /> Guía
              </button>
            }
          />
          <div className="p-4">
            {current && (
              <div className="mb-4 flex items-center gap-6 rounded-2xl bg-brand-500/10 p-4">
                <div>
                  <p className="text-xs text-brand-400">Actual</p>
                  <p className="text-3xl font-bold text-slate-50">{current.value} <span className="text-sm font-medium text-slate-400">{current.unit}</span></p>
                </div>
                {history.length >= 2 && (
                  <div>
                    <p className="text-xs text-slate-500">Cambio total</p>
                    <p className={clsx('text-xl font-bold', history[history.length - 1].value >= history[0].value ? 'text-rose-400' : 'text-brand-400')}>
                      {history[history.length - 1].value - history[0].value >= 0 ? '+' : ''}
                      {Math.round((history[history.length - 1].value - history[0].value) * 10) / 10} {current.unit}
                    </p>
                  </div>
                )}
              </div>
            )}
            {histLoading ? (
              <div className="flex h-48 items-center justify-center"><Spinner /></div>
            ) : series.length >= 2 ? (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={series}>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, fontSize: 12 }} labelStyle={{ color: '#94a3b8' }} />
                  <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={<Ruler className="h-5 w-5" />} title="Registra al menos 2 medidas" subtitle="Para ver la evolución en el gráfico." />
            )}
          </div>
        </Card>

        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Historial" />
            <div className="max-h-[320px] space-y-1.5 overflow-y-auto p-4 pt-2">
              {[...history].reverse().map((h) => (
                <div key={h.id} className="group flex items-center justify-between rounded-xl bg-slate-950/50 px-3.5 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-100">{h.value} {h.unit}</p>
                    <p className="text-[11px] text-slate-500">{fmtDate(h.recordedAt)}</p>
                  </div>
                  <button onClick={() => remove(h.id)} className="rounded-lg p-1.5 text-slate-600 opacity-0 transition-all hover:bg-rose-500/10 hover:text-rose-400 group-hover:opacity-100">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {history.length === 0 && <p className="py-6 text-center text-sm text-slate-600">Sin registros</p>}
            </div>
          </Card>

          <Card className="border-brand-500/20 bg-brand-500/5">
            <div className="p-5">
              <p className="flex items-center gap-2 text-xs font-medium text-brand-400"><Info className="h-3.5 w-3.5" /> Consejo</p>
              <p className="mt-2 text-sm text-slate-300">
                Mide a la misma hora y bajo las mismas condiciones (p. ej. en ayunas por la mañana) para reducir el ruido en la comparación.
              </p>
            </div>
          </Card>
        </div>
      </div>

      {/* Add modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Nueva medida">
        <div className="space-y-4">
          <Select label="Zona" value={form.measureKey} onChange={(e) => setForm((f) => ({ ...f, measureKey: e.target.value, unit: e.target.value === 'weight' ? 'kg' : 'cm' }))}>
            {BODY_MEASURES.map((m) => <option key={m.area} value={m.area}>{m.label}</option>)}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Valor" type="number" step="0.1" placeholder="Ej. 82" value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} />
            <Select label="Unidad" value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}>
              {form.measureKey === 'weight' ? (<><option value="kg">kg</option><option value="lb">lb</option></>) : (<><option value="cm">cm</option><option value="in">in</option></>)}
            </Select>
          </div>
          <Input label="Notas (opcional)" placeholder="Ej. en ayunas, por la mañana" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
          {error && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setAddOpen(false)}>Cancelar</Button>
            <Button className="flex-1" onClick={addMeasurement} loading={saving}>Guardar</Button>
          </div>
        </div>
      </Modal>

      {/* Guide modal */}
      <Modal open={!!guide} onClose={() => setGuide(null)} title={`Guía: ${guide?.label ?? ''}`} wide>
        {guide?.guide ? (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-brand-400">Ubicación</p>
              <p className="text-sm text-slate-300">{guide.guide.location}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-brand-400">Postura</p>
              <p className="text-sm text-slate-300">{guide.guide.posture}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-brand-400">Cómo colocar la cinta</p>
              <p className="text-sm text-slate-300">{guide.guide.tape}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-brand-400">Errores comunes</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-300">
                {guide.guide.errors.map((e) => <li key={e}>{e}</li>)}
              </ul>
            </div>
            <div className="rounded-xl bg-brand-500/10 px-3.5 py-2.5 text-sm text-brand-300">💡 {guide.guide.tip}</div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">No hay guía detallada para esta medida.</p>
        )}
      </Modal>
    </div>
  );
}
