import { useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UserRound,
  Ruler,
  Scale,
  TrendingUp,
  Dumbbell,
  History,
  Target,
  CalendarDays,
  Settings,
  LogOut,
  Menu,
  Dumbbell as LogoIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { clsx } from './ui';
import { Avatar } from './Avatar';
import { ReminderToast } from './ReminderToast';

const nav = [
  { to: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
  { to: '/body', label: 'Mi cuerpo', icon: UserRound },
  { to: '/measurements', label: 'Medidas', icon: Ruler },
  { to: '/weight', label: 'Peso', icon: Scale },
  { to: '/evolution', label: 'Evolución', icon: TrendingUp },
  { to: '/workouts', label: 'Rutinas', icon: Dumbbell },
  { to: '/history', label: 'Historial', icon: History },
  { to: '/goals', label: 'Objetivos', icon: Target },
  { to: '/calendar', label: 'Calendario', icon: CalendarDays },
  { to: '/settings', label: 'Ajustes', icon: Settings },
];

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const links = (
    <nav className="space-y-1">
      {nav.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            clsx(
              'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
              isActive ? 'bg-brand-500/15 text-brand-400' : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon className={clsx('h-[18px] w-[18px]', isActive ? 'text-brand-400' : 'text-slate-500 group-hover:text-slate-300')} />
              {label}
              {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-400" />}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  const userCard = (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
      <Avatar size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-100">{user?.name}</p>
        <p className="truncate text-xs text-slate-500">{user?.email}</p>
      </div>
      <button onClick={handleLogout} title="Cerrar sesión" className="rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-rose-400">
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.07),transparent_55%)]" />

      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col gap-6 border-r border-slate-800/80 bg-slate-950/90 p-5 backdrop-blur lg:flex">
        <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-slate-950 shadow-lg shadow-brand-500/25">
            <LogoIcon className="h-5 w-5" />
          </span>
          <span className="text-lg font-black tracking-tight">
            FITBODY <span className="text-brand-400">AI</span>
          </span>
        </button>
        <div className="flex-1 overflow-y-auto">{links}</div>
        {userCard}
      </aside>

      {/* Header mobile */}
      <header className="pt-safe sticky top-0 z-40 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/90 px-4 py-3 backdrop-blur lg:hidden">
        <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-slate-950">
            <LogoIcon className="h-4 w-4" />
          </span>
          <span className="text-base font-black tracking-tight">
            FITBODY <span className="text-brand-400">AI</span>
          </span>
        </button>
        <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-slate-300">
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Drawer mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="pb-safe absolute right-0 top-0 flex h-full w-72 max-w-[85vw] flex-col gap-6 border-l border-slate-800 bg-slate-950 p-5">
            <div className="flex items-center justify-between">
              <span className="text-base font-black">
                FITBODY <span className="text-brand-400">AI</span>
              </span>
              <button onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{links}</div>
            {userCard}
          </div>
        </div>
      )}

      <main className="relative lg:pl-64">
        <div className="pb-safe-2 mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <Outlet />
        </div>
      </main>

      <ReminderToast />
    </div>
  );
}

export function PageShell({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
