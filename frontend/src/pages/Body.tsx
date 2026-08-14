import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Ruler, Scale, RefreshCw } from 'lucide-react';
import { useFullProfile } from '../lib/hooks';
import { Avatar, toBodyData } from '../components/Avatar';
import { Badge, Card, CardHeader, EmptyState, Spinner, clsx } from '../components/ui';
import { BODY_MEASURES, MEASURE_LABELS, SEX_LABELS, fmtKg, round } from '../lib/format';

const hotzones: Record<string, { area: string; label: string; style: React.CSSProperties }> = {
  chest: { area: 'chest', label: 'Pecho / Hombros', style: { left: '8%', top: '38%' } },
  waist: { area: 'waist', label: 'Cintura / Abdomen', style: { left: '50%', top: '52%', transform: 'translate(-50%, 0)' } },
  hips: { area: 'hips', label: 'Cadera', style: { left: '80%', top: '64%', transform: 'translate(-100%, 0)' } },
  arm_r: { area: 'armRight', label: 'Brazo derecho', style: { left: '80%', top: '40%', transform: 'translate(-100%, 0)' } },
  arm_l: { area: 'armLeft', label: 'Brazo izquierdo', style: { left: '8%', top: '40%' } },
  leg_r: { area: 'thighRight', label: 'Muslo derecho', style: { left: '82%', top: '76%', transform: 'translate(-100%, 0)' } },
  leg_l: { area: 'thighLeft', label: 'Muslo izquierdo', style: { left: '12%', top: '76%' } },
};

export default function Body() {
  const { profile, measurements, weight, loading } = useFullProfile();
  const [selected, setSelected] = useState<string | null>(null);

  const latest = useMemo(() => {
    const map: Record<string, { value: number; unit: string }> = {};
    for (const m of measurements ?? []) if (!(m.measureKey in map)) map[m.measureKey] = { value: m.value, unit: m.unit };
    return map;
  }, [measurements]);

  const bodyData = useMemo(() => {
    const p = profile;
    const measure: Record<string, number> = {};
    for (const [key, v] of Object.entries(latest)) measure[key] = v.value;
    const bmi = p?.heightCm && weight ? round(weight.weightKg / (p.heightCm / 100) ** 2, 1) : undefined;
    return toBodyData({
      heightCm: p?.heightCm,
      weightKg: p?.weightKg ?? weight?.weightKg,
      gender: p?.sex as 'male' | 'female' | undefined,
      waistCm: measure.waist,
      chestCm: measure.chest,
      hipCm: measure.hips,
      armCm: measure.armRight,
      thighCm: measure.thighRight,
      bodyFatPct: undefined,
      bmi,
    });
  }, [profile, latest, weight]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-brand-400">
        <Spinner size="lg" />
      </div>
    );
  }

  const selectedMeasure = selected ? BODY_MEASURES.find((b) => b.area === selected) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50">Mi cuerpo</h1>
          <p className="mt-1 text-sm text-slate-500">Toca una zona del cuerpo para ver su medida más reciente.</p>
        </div>
        <Link to="/measurements" className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-all hover:bg-brand-400">
          <Ruler className="h-4 w-4" /> Registrar medidas
        </Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="p-6">
            <div className="relative mx-auto w-full max-w-[340px]">
              <Avatar size="lg" body={bodyData} />
              {/* Hotzones */}
              {Object.values(hotzones).map((hz) => {
                const val = latest[hz.area];
                const active = selected === hz.area;
                return (
                  <button
                    key={hz.area}
                    onClick={() => setSelected(active ? null : hz.area)}
                    style={hz.style}
                    className={clsx(
                      'absolute z-10 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all',
                      active ? 'bg-brand-500 text-slate-950 shadow-lg shadow-brand-500/40' : 'bg-slate-950/70 text-brand-400 ring-1 ring-brand-500/40 backdrop-blur hover:bg-slate-900'
                    )}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {MEASURE_LABELS[hz.area] ?? hz.label}
                    {val && <span className="opacity-80">{val.value}{val.unit === 'cm' ? 'cm' : ''}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        <div className="space-y-5 lg:col-span-2">
          {selectedMeasure && latest[selectedMeasure.area] && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="border-brand-500/30 bg-brand-500/5">
                <div className="p-5">
                  <p className="text-xs font-medium text-brand-400">{MEASURE_LABELS[selectedMeasure.area]}</p>
                  <p className="mt-1 text-3xl font-bold text-slate-50">
                    {latest[selectedMeasure.area].value} <span className="text-base font-medium text-slate-400">{latest[selectedMeasure.area].unit}</span>
                  </p>
                  <Link to={`/measurements?focus=${selectedMeasure.area}`} className="mt-2 inline-block text-xs font-medium text-brand-400 hover:text-brand-300">
                    Ver historial y guía →
                  </Link>
                </div>
              </Card>
            </motion.div>
          )}

          <Card>
            <CardHeader title="Resumen" action={<Link to="/profile" className="text-xs font-medium text-brand-400">Editar perfil</Link>} />
            <div className="space-y-3 p-5 pt-4 text-sm">
              <SummaryRow label="Altura" value={profile?.heightCm ? `${profile.heightCm} cm` : '—'} icon={<Ruler className="h-4 w-4" />} />
              <SummaryRow label="Peso" value={weight ? fmtKg(weight.weightKg) : '—'} icon={<Scale className="h-4 w-4" />} />
              <SummaryRow label="Sexo" value={profile?.sex ? SEX_LABELS[profile.sex] ?? profile.sex : '—'} icon={<Scale className="h-4 w-4" />} />
              <SummaryRow label="Edad" value={profile?.age != null ? `${profile.age} años` : '—'} icon={<Scale className="h-4 w-4" />} />
              {bodyData.bmi != null && (
                <SummaryRow label="IMC" value={`${bodyData.bmi} · ${bmiCat(bodyData.bmi)}`} icon={<Scale className="h-4 w-4" />} />
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Medidas rápidas" />
            <div className="grid grid-cols-3 gap-2.5 p-5 pt-4">
              {BODY_MEASURES.slice(0, 6).map((m) => {
                const v = latest[m.area];
                return (
                  <button key={m.area} onClick={() => setSelected(m.area)} className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-left transition-colors hover:border-brand-500/40">
                    <p className="text-[11px] text-slate-500">{m.label}</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-100">{v ? `${v.value} ${v.unit}` : '—'}</p>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      {Object.keys(latest).length === 0 && (
        <EmptyState
          icon={<RefreshCw className="h-6 w-6" />}
          title="Aún no hay medidas corporales"
          subtitle="Registra cintura, pecho, cadera y más con guías paso a paso para ver tu evolución."
          action={
            <Link to="/measurements" className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-slate-950">
              Empezar
            </Link>
          }
        />
      )}
    </div>
  );
}

function SummaryRow({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-slate-950/50 px-3.5 py-2.5">
      <span className="flex items-center gap-2 text-slate-400">{icon}{label}</span>
      <span className="font-semibold text-slate-100">{value}</span>
    </div>
  );
}

function bmiCat(bmi: number): string {
  if (bmi < 18.5) return 'Bajo peso';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Sobrepeso';
  return 'Obesidad';
}
