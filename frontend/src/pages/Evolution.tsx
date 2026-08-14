import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { TrendingUp, GitCompareArrows, CalendarRange, FileText, Target } from 'lucide-react';
import { api } from '../lib/api';
import type { Comparison, Projection, Report, TimeSeries } from '../lib/types';
import { Card, CardHeader, EmptyState, PageTitle, Segment, Spinner, clsx } from '../components/ui';
import { MEASURE_LABELS, fmtDate, fmtKg } from '../lib/format';

type Tab = 'weight' | 'measures' | 'compare' | 'projection' | 'report';

const periods = [
  { value: '30d', label: '1M' },
  { value: '3m', label: '3M' },
  { value: '6m', label: '6M' },
  { value: '1y', label: '1A' },
  { value: 'all', label: 'Todo' },
];

export default function Evolution() {
  const [tab, setTab] = useState<Tab>('weight');
  const [period, setPeriod] = useState('3m');
  const [metric, setMetric] = useState('weight');
  const [series, setSeries] = useState<TimeSeries | null>(null);
  const [comparisons, setComparisons] = useState<Comparison[]>([]);
  const [projection, setProjection] = useState<Projection | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (tab === 'weight' || tab === 'measures') {
      setLoading(true);
      api<TimeSeries>(`/progress/timeseries?period=${period}&metric=${metric}`)
        .then(setSeries)
        .finally(() => setLoading(false));
    }
  }, [tab, period, metric]);

  useEffect(() => {
    if (tab === 'compare') api<{ comparisons: Comparison[] }>('/progress/compare').then((d) => setComparisons(d.comparisons));
    if (tab === 'projection') api<Projection>('/progress/projection').then(setProjection);
    if (tab === 'report') api<Report>('/progress/report').then(setReport);
  }, [tab]);

  const measureKeys = ['weight', 'waist', 'chest', 'hips', 'shoulders', 'armRight', 'thighRight', 'body_fat'];

  return (
    <div className="space-y-6">
      <PageTitle title="Evolución" subtitle="Gráficos, comparaciones y proyecciones de tu progreso." />

      <Segment<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'weight', label: 'Peso' },
          { value: 'measures', label: 'Medidas' },
          { value: 'compare', label: 'Comparación' },
          { value: 'projection', label: 'Proyección' },
          { value: 'report', label: 'Reporte' },
        ]}
      />

      {(tab === 'weight' || tab === 'measures') && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {tab === 'measures' && (
              <div className="flex flex-wrap gap-2">
                {measureKeys.map((m) => (
                  <button key={m} onClick={() => setMetric(m)} className={clsx('rounded-full px-3 py-1.5 text-xs font-medium transition-all', metric === m ? 'bg-brand-500 text-slate-950' : 'bg-slate-800/70 text-slate-300')}>
                    {MEASURE_LABELS[m] ?? m}
                  </button>
                ))}
              </div>
            )}
            <div className="flex gap-1.5">
              {periods.map((p) => (
                <button key={p.value} onClick={() => setPeriod(p.value)} className={clsx('rounded-lg px-3 py-1.5 text-xs font-medium transition-all', period === p.value ? 'bg-slate-700 text-slate-100' : 'text-slate-500 hover:bg-slate-800')}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <Card>
            <CardHeader
              title={series?.label ?? 'Serie temporal'}
              subtitle={series?.change ? `Cambio: ${series.change.value >= 0 ? '+' : ''}${series.change.value} (${series.change.percent >= 0 ? '+' : ''}${series.change.percent}%)` : undefined}
            />
            <div className="p-4">
              {loading ? (
                <div className="flex h-64 items-center justify-center"><Spinner size="lg" /></div>
              ) : series && series.points.length >= 2 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={series.points.map((p) => ({ ...p, date: new Date(p.date).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }) }))}>
                    <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 11 }} domain={['auto', 'auto']} />
                    <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, fontSize: 12 }} labelStyle={{ color: '#94a3b8' }} />
                    <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState icon={<TrendingUp className="h-6 w-6" />} title="Sin datos suficientes" subtitle="Registra medidas o peso para ver la tendencia." />
              )}
            </div>
          </Card>
        </>
      )}

      {tab === 'compare' && (
        <Card>
          <CardHeader title="Antes vs ahora" subtitle="Primer registro frente al más reciente por zona." />
          <div className="grid gap-3 p-5 pt-4 sm:grid-cols-2">
            {comparisons.length === 0 && (
              <div className="col-span-full">
                <EmptyState icon={<GitCompareArrows className="h-6 w-6" />} title="Aún no hay comparación" subtitle="Necesitas al menos 2 registros por zona." />
              </div>
            )}
            {comparisons.map((c) => (
              <motion.div key={c.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-100">{c.label}</p>
                  <span className={clsx('text-xs font-bold', (c.change ?? 0) <= 0 && c.key !== 'weight' ? 'text-rose-400' : 'text-brand-400')}>
                    {c.change != null && `${c.change >= 0 ? '+' : ''}${c.change}${c.key === 'weight' ? ' kg' : ''}`}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-sm text-slate-500">
                  <span>{c.before != null ? (c.key === 'weight' ? fmtKg(c.before) : `${c.before}`) : '—'}</span>
                  <span className="text-slate-600">→</span>
                  <span className="font-medium text-slate-300">{c.now != null ? (c.key === 'weight' ? fmtKg(c.now) : `${c.now}`) : '—'}</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400" style={{ width: '100%' }} />
                </div>
              </motion.div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'projection' && (
        <Card>
          <CardHeader title="Proyección hacia tu objetivo" subtitle="Estimación basada en tu ritmo actual." />
          <div className="p-5 pt-4">
            {projection?.projection ? (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <PStat label="Actual" value={fmtKg(projection.projection.current)} />
                  <PStat label="Objetivo" value={fmtKg(projection.projection.target)} />
                  <PStat label="Falta" value={fmtKg(projection.projection.remaining)} color="text-amber-400" />
                </div>
                <div className="rounded-2xl bg-brand-500/10 p-4 text-center">
                  {projection.projection.estimatedWeeks != null ? (
                    <>
                      <p className="text-xs text-brand-400">Tiempo estimado al objetivo</p>
                      <p className="mt-1 text-3xl font-bold text-slate-50">{projection.projection.estimatedWeeks} semanas</p>
                      {projection.projection.estimatedDate && (
                        <p className="mt-1 text-xs text-slate-400">≈ {fmtDate(projection.projection.estimatedDate)}</p>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-slate-300">Tu ritmo actual no permite estimar una fecha. Sigue registrando tu peso.</p>
                  )}
                </div>
                <p className="flex items-start gap-2 text-xs text-slate-500">
                  <Target className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {projection.disclaimer}
                </p>
              </div>
            ) : (
              <EmptyState icon={<Target className="h-6 w-6" />} title={projection?.disclaimer ?? 'Sin datos para proyectar'} subtitle="Define un objetivo con peso meta y registra al menos 3 pesajes." />
            )}
          </div>
        </Card>
      )}

      {tab === 'report' && (
        <Card>
          <CardHeader title="Reporte mensual" subtitle={report ? `${report.period.from} → ${report.period.to}` : undefined} />
          <div className="p-5 pt-4">
            {report ? (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <PStat label="Peso inicial" value={report.weight.initial != null ? fmtKg(report.weight.initial) : '—'} />
                  <PStat label="Peso actual" value={report.weight.current != null ? fmtKg(report.weight.current) : '—'} />
                  <PStat label="Cambio" value={report.weight.change != null ? `${report.weight.change >= 0 ? '+' : ''}${report.weight.change} kg` : '—'} color={report.weight.change != null && report.weight.change <= 0 ? 'text-brand-400' : 'text-rose-400'} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-slate-950/50 p-4">
                    <p className="text-xs text-slate-500">Entrenamientos</p>
                    <p className="mt-1 text-2xl font-bold text-slate-50">{report.workouts.count}</p>
                    <p className="text-xs text-slate-500">{report.workouts.totalMinutes} min totales</p>
                  </div>
                  <div className="rounded-2xl bg-slate-950/50 p-4">
                    <p className="text-xs text-slate-500">Cambio de cintura</p>
                    <p className="mt-1 text-2xl font-bold text-slate-50">{report.waistChange != null ? `${report.waistChange >= 0 ? '+' : ''}${report.waistChange} cm` : '—'}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-500">{report.disclaimer}</p>
              </div>
            ) : (
              <div className="flex h-48 items-center justify-center"><Spinner /></div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

function PStat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 text-lg font-bold text-slate-50 ${color ?? ''}`}>{value}</p>
    </div>
  );
}
