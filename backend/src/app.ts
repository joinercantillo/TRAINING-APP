import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env';
import { apiLimiter } from './middleware/rateLimit';
import { errorHandler, notFoundHandler } from './middleware/error';

import authRoutes from './modules/auth/auth.routes';
import profileRoutes from './modules/profile/profile.routes';
import measurementsRoutes from './modules/measurements/measurements.routes';
import weightRoutes from './modules/weight/weight.routes';
import dailyStateRoutes from './modules/daily-state/daily-state.routes';
import healthRoutes from './modules/health/health.routes';
import goalsRoutes from './modules/goals/goals.routes';
import exercisesRoutes from './modules/exercises/exercises.routes';
import equipmentRoutes from './modules/equipment/equipment.routes';
import workoutsRoutes from './modules/workouts/workouts.routes';
import progressRoutes from './modules/progress/progress.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';
import alertsRoutes from './modules/alerts/alerts.routes';
import calendarRoutes from './modules/calendar/calendar.routes';
import exportRoutes from './modules/export/export.routes';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  const corsOrigins = env.corsOrigin.split(',').map((s) => s.trim()).filter(Boolean);
  app.use(
    cors(
      corsOrigins.includes('*')
        ? { origin: true, credentials: true }
        : { origin: corsOrigins, credentials: true },
    ),
  );
  app.use(express.json({ limit: '1mb' }));
  if (env.nodeEnv !== 'test') app.use(morgan('dev'));
  app.use('/api', apiLimiter);

  // Rutas
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'fitbody-ai', time: new Date().toISOString() }));
  app.use('/api/auth', authRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/measurements', measurementsRoutes);
  app.use('/api/weight', weightRoutes);
  app.use('/api/daily-state', dailyStateRoutes);
  app.use('/api/health-conditions', healthRoutes);
  app.use('/api/goals', goalsRoutes);
  app.use('/api/exercises', exercisesRoutes);
  app.use('/api/equipment', equipmentRoutes);
  app.use('/api/workouts', workoutsRoutes);
  app.use('/api/progress', progressRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/alerts', alertsRoutes);
  app.use('/api/calendar', calendarRoutes);
  app.use('/api/export', exportRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
