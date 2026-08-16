import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Dumbbell, LogIn, Server, Sparkles } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { ApiError, getApiBase, setApiBase } from '../lib/api';
import { Button, Input, Spinner } from '../components/ui';

const DEMOS = [
  { label: 'Principiante', email: 'demo.principiante@fitbody.app' },
  { label: 'Intermedio', email: 'demo.intermedio@fitbody.app' },
  { label: 'Avanzado', email: 'demo.avanzado@fitbody.app' },
  { label: 'Adulto mayor', email: 'demo.adulto.mayor@fitbody.app' },
  { label: 'Mujer', email: 'demo.mujer@fitbody.app' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showServer, setShowServer] = useState(false);
  const [serverUrl, setServerUrl] = useState(getApiBase());
  const [serverMsg, setServerMsg] = useState<string | null>(null);

  const saveServer = () => {
    setApiBase(serverUrl.trim());
    setServerMsg(serverUrl.trim() ? `Servidor guardado: ${serverUrl.trim()}` : 'Usando el mismo dominio de la app');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('demo12345');
    setError(null);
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
          <p className="mt-2 text-sm text-slate-400">Tu entrenamiento personalizado, generado para ti.</p>
        </div>

        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl backdrop-blur">
          <h2 className="mb-5 text-lg font-semibold text-slate-100">Iniciar sesión</h2>

          <form onSubmit={submit} className="space-y-4">
            <Input
              label="Correo electrónico"
              type="email"
              required
              autoComplete="email"
              placeholder="tu@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Contraseña"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>
            )}

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              {loading ? 'Entrando…' : (<><LogIn className="h-4 w-4" /> Entrar</>)}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-600">
            <span className="h-px flex-1 bg-slate-800" />
            O usa una cuenta demo
            <span className="h-px flex-1 bg-slate-800" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            {DEMOS.map((d) => (
              <button
                key={d.email}
                onClick={() => fillDemo(d.email)}
                className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-brand-500/40 hover:text-brand-300"
              >
                <Sparkles className="h-3.5 w-3.5 text-brand-500" />
                {d.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-center text-xs text-slate-600">Contraseña de demos: <span className="font-mono text-slate-400">demo12345</span></p>

          <p className="mt-6 text-center text-sm text-slate-400">
            ¿Aún no tienes cuenta?{' '}
            <Link to="/register" className="font-semibold text-brand-400 hover:text-brand-300">
              Regístrate
            </Link>
          </p>

          <div className="mt-4 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => setShowServer((s) => !s)}
              className="flex w-full items-center justify-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-brand-400"
            >
              <Server className="h-3.5 w-3.5" />
              {showServer ? 'Ocultar' : 'Configurar servidor'}
              {getApiBase() && <span className="ml-1 truncate text-slate-600">({getApiBase()})</span>}
            </button>
            {showServer && (
              <div className="mt-3 space-y-2">
                <Input
                  label="URL del servidor"
                  type="url"
                  placeholder="https://fitbody-api.onrender.com"
                  value={serverUrl}
                  onChange={(e) => { setServerUrl(e.target.value); setServerMsg(null); }}
                />
                <Button type="button" variant="outline" size="sm" className="w-full" onClick={saveServer}>
                  Guardar servidor
                </Button>
                {serverMsg && <p className="text-xs text-brand-300">{serverMsg}</p>}
                <p className="text-[11px] leading-relaxed text-slate-600">
                  Úsalo si la app no encuentra el servidor (por ejemplo en la APK). Déjalo vacío para usar el mismo
                  dominio de la app.
                </p>
              </div>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-600">
          La información de salud es confidencial. No reemplaza el consejo médico profesional.
        </p>
      </div>
    </div>
  );
}
