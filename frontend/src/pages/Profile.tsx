import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, Palette } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useFullProfile } from '../lib/hooks';
import { Avatar, TONE_PALETTES, toBodyData } from '../components/Avatar';
import { Badge, Button, Card, CardHeader, Input, PageTitle, Select, Spinner, clsx } from '../components/ui';
import { BirthDateInput } from '../components/BirthDateInput';
import { GOALS, LEVEL_LABELS, SEX_LABELS, fmtKg, round } from '../lib/format';

export default function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { profile, weight, loading } = useFullProfile();
  const [form, setForm] = useState({
    birthDate: '',
    sex: 'male',
    heightCm: '',
    weightKg: '',
    experienceLevel: 'beginner',
    goal: 'general',
    place: 'home',
    daysPerWeek: 3,
    minutesPerSession: 45,
    lowImpact: false,
    units: 'metric',
    notes: '',
  });
  const [palette, setPalette] = useState(localStorage.getItem('fitbody_palette') ?? 'default');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setForm({
      birthDate: profile.birthDate ? profile.birthDate.slice(0, 10) : '',
      sex: profile.sex ?? 'male',
      heightCm: profile.heightCm != null ? String(profile.heightCm) : '',
      weightKg: profile.weightKg != null ? String(profile.weightKg) : '',
      experienceLevel: profile.experienceLevel ?? 'beginner',
      goal: profile.goal ?? 'general',
      place: profile.place ?? 'home',
      daysPerWeek: profile.daysPerWeek ?? 3,
      minutesPerSession: profile.minutesPerSession ?? 45,
      lowImpact: profile.lowImpact ?? false,
      units: profile.units ?? 'metric',
      notes: profile.notes ?? '',
    });
  }, [profile]);

  if (loading) {
    return <div className="flex min-h-[50vh] items-center justify-center"><Spinner size="lg" /></div>;
  }

  const set = (k: string) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    setSaving(true);
    setSaved(false);
    try {
      await api('/profile', {
        method: 'PUT',
        body: {
          birthDate: new Date(form.birthDate + 'T12:00:00').toISOString(),
          sex: form.sex,
          heightCm: Number(form.heightCm),
          weightKg: Number(form.weightKg),
          experienceLevel: form.experienceLevel,
          goal: form.goal,
          place: form.place,
          daysPerWeek: Number(form.daysPerWeek),
          minutesPerSession: Number(form.minutesPerSession),
          lowImpact: form.lowImpact,
          units: form.units,
          notes: form.notes || undefined,
        },
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const bmi = form.heightCm && form.weightKg ? round(Number(form.weightKg) / (Number(form.heightCm) / 100) ** 2, 1) : null;

  return (
    <div className="space-y-6">
      <PageTitle title="Mi perfil" subtitle="Tus datos de entrenamiento y personalización." />

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <div className="flex flex-col items-center p-6 text-center">
            <div className="relative mx-auto w-full max-w-[220px]">
              <Avatar size="lg" body={toBodyData({ heightCm: Number(form.heightCm) || undefined, weightKg: Number(form.weightKg) || undefined, gender: form.sex as 'male' | 'female' | undefined, bmi: bmi ?? undefined })} palette={palette} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-50">{user?.name}</h3>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Badge color="info">{LEVEL_LABELS[form.experienceLevel] ?? form.experienceLevel}</Badge>
              <Badge>{GOALS.find((g) => g.value === form.goal)?.label ?? form.goal}</Badge>
            </div>
            {bmi != null && <p className="mt-2 text-xs text-slate-500">IMC: {bmi}</p>}

            <div className="mt-6 w-full">
              <p className="mb-2 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-400">
                <Palette className="h-3.5 w-3.5" /> Tono de la silueta
              </p>
              <div className="flex justify-center gap-2">
                {Object.entries(TONE_PALETTES).map(([k, v]) => (
                  <button
                    key={k}
                    onClick={() => { setPalette(k); localStorage.setItem('fitbody_palette', k); }}
                    title={k}
                    className={clsx('h-8 w-8 rounded-full transition-all', palette === k ? 'ring-2 ring-brand-400 ring-offset-2 ring-offset-slate-900' : 'opacity-70 hover:opacity-100')}
                    style={{ background: v.skin }}
                  />
                ))}
              </div>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader title="Datos de entrenamiento" />
          <div className="grid gap-4 p-5 pt-4 sm:grid-cols-2">
            <BirthDateInput value={form.birthDate} onChange={(iso) => setForm((f) => ({ ...f, birthDate: iso }))} />
            <Select label="Sexo" value={form.sex} onChange={set('sex')}>
              {Object.entries(SEX_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            <Input label="Altura (cm)" type="number" min={60} max={250} value={form.heightCm} onChange={set('heightCm')} />
            <Input label="Peso (kg)" type="number" min={15} max={400} step={0.1} value={form.weightKg} onChange={set('weightKg')} />
            <Select label="Nivel de experiencia" value={form.experienceLevel} onChange={set('experienceLevel')}>
              {Object.entries(LEVEL_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            <Select label="Objetivo principal" value={form.goal} onChange={set('goal')}>
              {GOALS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </Select>
            <Select label="Lugar de entrenamiento" value={form.place} onChange={set('place')}>
              <option value="home">En casa</option>
              <option value="gym">Gimnasio</option>
            </Select>
            <Select label="Días por semana" value={form.daysPerWeek} onChange={(e) => setForm((f) => ({ ...f, daysPerWeek: Number(e.target.value) }))}>
              {[1, 2, 3, 4, 5, 6, 7].map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
            <Select label="Minutos por sesión" value={form.minutesPerSession} onChange={(e) => setForm((f) => ({ ...f, minutesPerSession: Number(e.target.value) }))}>
              {[15, 20, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} min</option>)}
            </Select>
            <Select label="Sistema de unidades" value={form.units} onChange={set('units')}>
              <option value="metric">Métrico (kg / cm)</option>
              <option value="imperial">Imperial (lb / in)</option>
            </Select>
            <div className="sm:col-span-2">
              <Input label="Notas (opcional)" placeholder="Lesiones, preferencias, etc." value={form.notes} onChange={set('notes')} />
            </div>
          </div>
          <div className="p-5 pt-0">
            <label className="mb-4 flex cursor-pointer items-center gap-3 rounded-xl border border-slate-800 px-4 py-3">
              <input type="checkbox" checked={form.lowImpact} onChange={(e) => setForm((f) => ({ ...f, lowImpact: e.target.checked }))} className="h-4 w-4 accent-brand-500" />
              <span className="text-sm text-slate-300">Prefiero ejercicios de bajo impacto</span>
            </label>
            <div className="flex items-center gap-3">
              <Button onClick={save} loading={saving}>
                <Save className="h-4 w-4" /> Guardar cambios
              </Button>
              {saved && <Badge color="primary">Guardado ✓</Badge>}
              {weight && <p className="ml-auto text-xs text-slate-500">Último pesaje: {fmtKg(weight.weightKg)}</p>}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
