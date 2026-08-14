import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './lib/auth';
import { api } from './lib/api';
import type { Profile as ProfileData } from './lib/types';
import { Layout } from './components/Layout';
import { Spinner } from './components/ui';
import Login from './pages/Login';
import Register from './pages/Register';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import Body from './pages/Body';
import Measurements from './pages/Measurements';
import Weight from './pages/Weight';
import Evolution from './pages/Evolution';
import Workouts from './pages/Workouts';
import WorkoutDetail from './pages/WorkoutDetail';
import Train from './pages/Train';
import History from './pages/History';
import Goals from './pages/Goals';
import CalendarPage from './pages/CalendarPage';
import Settings from './pages/Settings';
import Profile from './pages/Profile';

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950">
      <div className="flex flex-col items-center gap-4 text-brand-400">
        <Spinner size="lg" />
        <p className="text-sm text-slate-500">Cargando FITBODY AI…</p>
      </div>
    </div>
  );
}

function RequireAuth({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function RequireOnboarding({ children }: { children: JSX.Element }) {
  const [profile, setProfile] = useState<{ exists: boolean; done: boolean } | null>(null);
  useEffect(() => {
    api<ProfileData | null>('/profile')
      .then((p) => setProfile({ exists: !!p, done: p?.isOnboarded ?? false }))
      .catch(() => setProfile({ exists: false, done: false }));
  }, []);
  if (!profile) return <FullScreenLoader />;
  if (!profile.exists || !profile.done) return <Navigate to="/onboarding" replace />;
  return children;
}

export default function App() {
  const { user, loading } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={!user && !loading ? <Login /> : <Navigate to="/dashboard" replace />} />
      <Route path="/register" element={!user && !loading ? <Register /> : <Navigate to="/dashboard" replace />} />

      <Route
        path="/onboarding"
        element={
          <RequireAuth>
            <Onboarding />
          </RequireAuth>
        }
      />

      <Route
        element={
          <RequireAuth>
            <RequireOnboarding>
              <Layout />
            </RequireOnboarding>
          </RequireAuth>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/body" element={<Body />} />
        <Route path="/measurements" element={<Measurements />} />
        <Route path="/weight" element={<Weight />} />
        <Route path="/evolution" element={<Evolution />} />
        <Route path="/workouts" element={<Workouts />} />
        <Route path="/workouts/:id" element={<WorkoutDetail />} />
        <Route path="/train/:planId" element={<Train />} />
        <Route path="/history" element={<History />} />
        <Route path="/goals" element={<Goals />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
