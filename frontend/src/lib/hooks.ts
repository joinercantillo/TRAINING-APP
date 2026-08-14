import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import type { DashboardData, Profile, HealthCondition, WeightRecord, BodyMeasurement } from './types';

export interface FullProfile {
  profile: Profile | null;
  equipment: string[];
  conditions: (HealthCondition & { conditionKey: string })[];
  weight: WeightRecord | null;
  measurements: BodyMeasurement[];
}

export function useFullProfile() {
  const [data, setData] = useState<FullProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api<FullProfile>('/profile/full');
      setData(d);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar perfil');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...data, loading, error, reload: load };
}

export function useDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api<DashboardData>('/dashboard');
      setData(d);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}

export function useWeightSeries() {
  const [data, setData] = useState<{ date: string; value: number }[] | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api<{ metric: string; points: { date: string; value: number }[]; change: unknown }>('/progress/timeseries?period=3m&metric=weight')
      .then((d) => setData(d.points))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, []);
  return { data, loading };
}
