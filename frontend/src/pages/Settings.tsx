import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, HeartPulse, Dumbbell, LogOut, Moon, Sun, Battery, Activity, Server, BellRing } from 'lucide-react';
import { api } from '../lib/api';
import { getTokens, getApiBase, setApiBase } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useFullProfile } from '../lib/hooks';
import { useTheme } from '../lib/theme';
import { loadReminders, saveReminders, DEFAULT_REMINDERS, type ReminderConfig, type ReminderItem } from '../lib/reminders';
import { Badge, Button, Card, CardHeader, Input, PageTitle, Select, Spinner, clsx } from '../components/ui';
import { EQUIPMENT_LABELS, HEALTH_CONDITIONS, HEALTH_CONDITION_LABELS, HOME_EQUIPMENT, GYM_EQUIPMENT } from '../lib/format';

const EXPORTS = [
  { key: 'measurements', label: 'Medidas', desc: 'Todas tus medidas corporales' },
  { key: 'weight', label: 'Peso', desc: 'Historial de pesajes' },
  { key: 'workouts', label: 'Entrenamientos', desc: 'Sesiones completadas' },
  { key: 'full', label: 'Todo (JSON)', desc: 'Exportación completa' },
];

export default function Settings() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { profile, equipment, conditions, reload } = useFullProfile();
  const [myEquip, setMyEquip] = useState<string[]>(equipment ?? []);
  const [savingEquip, setSavingEquip] = useState(false);
  const [daily, setDaily] = useState<Record<string, number | null>>({ energy: null, sleep: null, fatigue: null, pain: null, stress: null });
  const [savingDaily, setSavingDaily] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState(getApiBase());
  const [serverMsg, setServerMsg] = useState<string | null>(null);
  const [theme, setTheme] = useTheme();
  const [reminders, setReminders] = useState<ReminderConfig>(loadReminders);

  const updateReminder = (id: string, patch: Partial<ReminderItem>) => {
    setReminders((cfg) => ({
      ...cfg,
      items: cfg.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  };

  const saveRemindersCfg = () => {
    saveReminders(reminders);
    setSavedMsg('Recuerdos saludables guardados');
  };

  const resetReminders = () => {
    const cfg = { enabled: true, items: DEFAULT_REMINDERS };
    setReminders(cfg);
    saveReminders(cfg);
    setSavedMsg('Recuerdos restablecidos');
  };

  const saveServer = () => {
    setApiBase(serverUrl.trim());
    setServerMsg(serverUrl.trim() ? `Servidor guardado: ${serverUrl.trim()}` : 'Usando el mismo dominio de la app');
  };

  useEffect(() => {
    if (equipment) setMyEquip(equipment);
  }, [equipment]);

  const saveEquipment = async () => {
    setSavingEquip(true);
    try {
      await api('/equipment/mine', { method: 'PUT', body: { equipment: myEquip } });
      setSavedMsg('Equipamiento actualizado');
      await reload();
    } finally {
      setSavingEquip(false);
    }
  };

  const saveDaily = async () => {
    setSavingDaily(true);
    try {
      await api('/daily-state', {
        method: 'POST',
        body: Object.fromEntries(Object.entries(daily).filter(([, v]) => v != null)),
      });
      setSavedMsg('Estado del día registrado');
    } finally {
      setSavingDaily(false);
    }
  };

  const removeCondition = async (id: string) => {
    await api(`/health/${id}`, { method: 'DELETE' });
    await reload();
  };

  const download = async (resource: string, format: string) => {
    const { access } = getTokens();
    const res = await fetch(`${getApiBase()}/api/export/${resource}?format=${format}`, {
      headers: access ? { Authorization: `Bearer ${access}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fitbody-${resource}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const checkIn = (k: string) => (v: string) => setDaily((d) => ({ ...d, [k]: v === '' ? null : Number(v) }));

  return (
    <div className="space-y-6">
      <PageTitle title="Ajustes" subtitle="Personaliza tu cuenta, salud y datos." />

      {savedMsg && (
        <p className="rounded-xl border border-brand-500/30 bg-brand-500/10 px-3 py-2 text-sm text-brand-300">{savedMsg}</p>
      )}

      {/* Daily check-in */}
      <Card>
        <CardHeader title="Cómo te sientes hoy" subtitle="Esto ajusta tu próxima rutina." />
        <div className="grid grid-cols-2 gap-4 p-5 pt-4 sm:grid-cols-3">
          <DailySlider label="Energía" icon={<Battery className="h-4 w-4" />} value={daily.energy} onChange={checkIn('energy')} />
          <DailySlider label="Sueño" icon={<Moon className="h-4 w-4" />} value={daily.sleep} onChange={checkIn('sleep')} />
          <DailySlider label="Fatiga" icon={<Activity className="h-4 w-4" />} value={daily.fatigue} onChange={checkIn('fatigue')} />
          <DailySlider label="Dolor" icon={<Activity className="h-4 w-4" />} value={daily.pain} onChange={checkIn('pain')} />
          <DailySlider label="Estrés" icon={<Activity className="h-4 w-4" />} value={daily.stress} onChange={checkIn('stress')} />
        </div>
        <div className="px-5 pb-5">
          <Button onClick={saveDaily} loading={savingDaily}>Guardar estado del día</Button>
        </div>
      </Card>

      {/* Equipment */}
      <Card>
        <CardHeader title="Equipamiento disponible" subtitle="Los ejercicios se adaptarán a tu equipamiento." />
        <div className="p-5 pt-4">
          <p className="mb-2 text-xs font-medium text-slate-400">En casa</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {HOME_EQUIPMENT.map((e) => (
              <EquipToggle key={e.code} active={myEquip.includes(e.code)} label={e.name} onClick={() => setMyEquip((list) => (list.includes(e.code) ? list.filter((x) => x !== e.code) : [...list, e.code]))} />
            ))}
          </div>
          <p className="mb-2 mt-4 text-xs font-medium text-slate-400">Gimnasio</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {GYM_EQUIPMENT.map((e) => (
              <EquipToggle key={e.code} active={myEquip.includes(e.code)} label={e.name} onClick={() => setMyEquip((list) => (list.includes(e.code) ? list.filter((x) => x !== e.code) : [...list, e.code]))} />
            ))}
          </div>
          <div className="mt-4">
            <Button onClick={saveEquipment} loading={savingEquip}>Guardar equipamiento</Button>
          </div>
        </div>
      </Card>

      {/* Health */}
      <Card>
        <CardHeader title="Condiciones de salud" subtitle="Declaradas y tenidas en cuenta en tus rutinas." />
        <div className="p-5 pt-4">
          {conditions && conditions.length > 0 ? (
            <div className="space-y-2">
              {conditions.map((c) => (
                <div key={c.id} className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-3.5 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="flex items-center gap-2 text-sm font-medium text-slate-200">
                      <HeartPulse className="h-4 w-4 text-amber-400" />
                      {HEALTH_CONDITION_LABELS[c.conditionKey] ?? c.conditionKey}
                    </p>
                    <Button size="sm" variant="ghost" onClick={() => removeCondition(c.id)}>Quitar</Button>
                  </div>
                  {c.warning && <p className="mt-1.5 text-xs text-slate-400">{c.warning}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">Sin condiciones declaradas.</p>
          )}
          <p className="mt-3 text-xs text-slate-600">Las condiciones se declararon durante el onboarding. Para modificarlas, quítalas aquí o actualiza tu perfil.</p>
        </div>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader title="Apariencia" subtitle="Elige el tema visual de la app." />
        <div className="flex flex-wrap gap-3 p-5 pt-4">
          <button
            onClick={() => setTheme('dark')}
            className={clsx('flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-all', theme === 'dark' ? 'border-brand-500/60 bg-brand-500/10 text-brand-300' : 'border-slate-800 text-slate-400 hover:border-slate-600')}
          >
            <Moon className="h-4 w-4" /> Oscuro
          </button>
          <button
            onClick={() => setTheme('light')}
            className={clsx('flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-all', theme === 'light' ? 'border-brand-500/60 bg-brand-500/10 text-brand-300' : 'border-slate-800 text-slate-400 hover:border-slate-600')}
          >
            <Sun className="h-4 w-4" /> Claro
          </button>
        </div>
      </Card>

      {/* Healthy reminders */}
      <Card>
        <CardHeader title="Recuerdos saludables" subtitle="Avisos dentro de la app para cuidarte durante el día." action={<BellRing className="h-4 w-4 text-brand-400" />} />
        <div className="p-5 pt-4">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 px-4 py-3">
            <span className="text-sm font-medium text-slate-200">Activar recordatorios</span>
            <span className={clsx('relative inline-flex h-6 w-11 items-center rounded-full transition-colors', reminders.enabled ? 'bg-brand-500' : 'bg-slate-700')}>
              <input
                type="checkbox"
                className="peer sr-only"
                checked={reminders.enabled}
                onChange={(e) => setReminders((cfg) => ({ ...cfg, enabled: e.target.checked }))}
              />
              <span className={clsx('absolute h-4 w-4 rounded-full bg-white transition-transform', reminders.enabled ? 'translate-x-6' : 'translate-x-1')} />
            </span>
          </label>

          <div className="mt-4 space-y-2">
            {reminders.items.map((it) => (
              <div key={it.id} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/40 px-3.5 py-3">
                <span className="text-lg">{it.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className={clsx('text-sm font-medium', it.enabled ? 'text-slate-200' : 'text-slate-500')}>{it.title}</p>
                  <p className="truncate text-xs text-slate-600">{it.message}</p>
                </div>
                <Input
                  type="time"
                  value={it.time}
                  className="w-28 px-2 py-1.5 text-xs"
                  onChange={(e) => updateReminder(it.id, { time: e.target.value })}
                />
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-brand-500"
                  checked={it.enabled}
                  onChange={(e) => updateReminder(it.id, { enabled: e.target.checked })}
                />
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={saveRemindersCfg}>Guardar recordatorios</Button>
            <Button variant="ghost" onClick={resetReminders}>Restablecer</Button>
          </div>
          <p className="mt-3 text-xs text-slate-600">Los avisos aparecen dentro de la app cuando está abierta, a la hora que elijas.</p>
        </div>
      </Card>

      {/* Server */}
      <Card>
        <CardHeader title="Servidor" subtitle="Dónde se conecta la app. Útil en la APK o si cambias de servidor." />
        <div className="p-5 pt-4">
          <Input
            label="URL del servidor"
            type="url"
            placeholder="https://fitbody-api.onrender.com"
            value={serverUrl}
            onChange={(e) => { setServerUrl(e.target.value); setServerMsg(null); }}
            hint="Déjalo vacío para usar el mismo dominio de la app."
          />
          <div className="mt-3 flex items-center gap-3">
            <Button onClick={saveServer}>Guardar servidor</Button>
            <Button variant="ghost" onClick={() => { setServerUrl(''); setApiBase(''); setServerMsg('Usando el mismo dominio de la app'); }}>
              Restablecer
            </Button>
          </div>
          {serverMsg && <p className="mt-2 flex items-center gap-1.5 text-xs text-brand-300"><Server className="h-3.5 w-3.5" />{serverMsg}</p>}
        </div>
      </Card>

      {/* Export */}
      <Card>
        <CardHeader title="Exportar mis datos" subtitle="Descarga tus datos en CSV o JSON." />
        <div className="grid gap-2.5 p-5 pt-4 sm:grid-cols-2">
          {EXPORTS.map((e) => (
            <div key={e.key} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/40 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-slate-200">{e.label}</p>
                <p className="text-xs text-slate-500">{e.desc}</p>
              </div>
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" onClick={() => download(e.key, 'csv')}>CSV</Button>
                <Button size="sm" variant="outline" onClick={() => download(e.key, 'json')}>JSON</Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Account */}
      <Card>
        <CardHeader title="Cuenta" subtitle={profile ? `Perfil: ${profile.sex ?? '—'} · ${profile.experienceLevel}` : undefined} />
        <div className="p-5 pt-4">
          <Button variant="danger" onClick={() => { logout(); navigate('/login'); }}>
            <LogOut className="h-4 w-4" /> Cerrar sesión
          </Button>
        </div>
      </Card>
    </div>
  );
}

function EquipToggle({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className={clsx('flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-all', active ? 'border-brand-500/60 bg-brand-500/10 text-brand-300' : 'border-slate-800 text-slate-300 hover:border-slate-700')}>
      <Dumbbell className={clsx('h-4 w-4 shrink-0', active ? 'text-brand-400' : 'text-slate-600')} />
      {label}
    </button>
  );
}

function DailySlider({ label, icon, value, onChange }: { label: string; icon: React.ReactNode; value: number | null; onChange: (v: string) => void }) {
  return (
    <div className="rounded-xl bg-slate-950/50 p-3.5">
      <p className="flex items-center gap-1.5 text-xs font-medium text-slate-400">{icon}{label}</p>
      <div className="mt-2 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => onChange(String(n))} className={clsx('h-2 flex-1 rounded-full transition-all', (value ?? 0) >= n ? 'bg-brand-500' : 'bg-slate-800')} />
        ))}
      </div>
      <p className="mt-1 text-center text-[11px] text-slate-600">{value ? `Nivel ${value}` : 'Sin dato'}</p>
    </div>
  );
}
