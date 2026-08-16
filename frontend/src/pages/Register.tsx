import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Dumbbell } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { ApiError } from '../lib/api';
import { Button, Input } from '../components/ui';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const set = (k: string) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.password.length < 8) return setError('La contraseña debe tener al menos 8 caracteres');
    if (form.password !== form.confirm) return setError('Las contraseñas no coinciden');
    setLoading(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      navigate('/onboarding');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo crear la cuenta');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.12),transparent_55%)]" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500 text-slate-950 shadow-2xl shadow-brand-500/30">
            <Dumbbell className="h-7 w-7" />
          </span>
          <h1 className="text-3xl font-black tracking-tight text-slate-50">
            FITBODY <span className="text-brand-400">AI</span>
          </h1>
          <p className="mt-2 text-sm text-slate-400">Crea tu cuenta y empieza en 2 minutos.</p>
        </div>

        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl backdrop-blur">
          <h2 className="mb-5 text-lg font-semibold text-slate-100">Crear cuenta</h2>
          <form onSubmit={submit} className="space-y-4">
            <Input label="Nombre" required placeholder="Tu nombre" value={form.name} onChange={set('name')} />
            <Input label="Correo electrónico" type="email" required placeholder="tu@correo.com" value={form.email} onChange={set('email')} />
            <Input label="Contraseña" type="password" required hint="Mínimo 8 caracteres" value={form.password} onChange={set('password')} />
            <Input label="Confirmar contraseña" type="password" required value={form.confirm} onChange={set('confirm')} />

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>
            )}

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Crear cuenta
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="font-semibold text-brand-400 hover:text-brand-300">
              Inicia sesión
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
