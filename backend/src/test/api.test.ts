import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

async function registerUser(email: string) {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Test User',
    email,
    password: 'claveSegura123',
  });
  return res;
}

describe('API - Autenticación y validación', () => {
  it('registra un usuario y devuelve tokens', async () => {
    const res = await registerUser('api-test-1@fitbody.app');
    expect(res.status).toBe(201);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.refreshToken).toBeTruthy();
  });

  it('no permite registros duplicados', async () => {
    await registerUser('api-test-dup@fitbody.app');
    const res = await registerUser('api-test-dup@fitbody.app');
    expect(res.status).toBe(409);
  });

  it('rechaza contraseñas débiles', async () => {
    const res = await registerUser('bad@fitbody.app').then(() =>
      request(app)
        .post('/api/auth/register')
        .send({ name: 'X', email: 'bad2@fitbody.app', password: '123' }),
    );
    expect(res.status).toBe(422);
  });

  it('inicia sesión con credenciales correctas', async () => {
    await registerUser('api-test-login@fitbody.app');
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'api-test-login@fitbody.app', password: 'claveSegura123' });
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
  });

  it('rechaza credenciales incorrectas', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'api-test-login@fitbody.app', password: 'incorrecta' });
    expect(res.status).toBe(401);
  });

  it('acceso protegido sin token devuelve 401', async () => {
    const res = await request(app).get('/api/profile');
    expect(res.status).toBe(401);
  });
});

describe('API - Perfil y validación de datos corporales', () => {
  let token = '';

  beforeAll(async () => {
    const res = await registerUser('api-test-profile@fitbody.app');
    token = res.body.data.accessToken;
  });

  it('rechaza altura imposible (900 cm)', async () => {
    const res = await request(app)
      .post('/api/profile/onboard')
      .set('Authorization', `Bearer ${token}`)
      .send({
        birthDate: '1995-01-01',
        sex: 'male',
        heightCm: 900,
        weightKg: 80,
        experienceLevel: 'beginner',
        goal: 'lose_fat',
        place: 'home',
        daysPerWeek: 3,
        minutesPerSession: 30,
        equipment: [],
        conditions: [],
      });
    expect(res.status).toBe(422);
  });

  it('rechaza peso negativo', async () => {
    const res = await request(app)
      .post('/api/profile/onboard')
      .set('Authorization', `Bearer ${token}`)
      .send({
        birthDate: '1995-01-01',
        sex: 'male',
        heightCm: 175,
        weightKg: -20,
        experienceLevel: 'beginner',
        goal: 'lose_fat',
        place: 'home',
        daysPerWeek: 3,
        minutesPerSession: 30,
        equipment: [],
        conditions: [],
      });
    expect(res.status).toBe(422);
  });

  it('completa el onboarding correctamente', async () => {
    const res = await request(app)
      .post('/api/profile/onboard')
      .set('Authorization', `Bearer ${token}`)
      .send({
        birthDate: '1995-01-01',
        sex: 'male',
        heightCm: 175,
        weightKg: 80,
        experienceLevel: 'beginner',
        goal: 'lose_fat',
        place: 'home',
        daysPerWeek: 3,
        minutesPerSession: 30,
        equipment: ['dumbbells'],
        conditions: [],
      });
    expect(res.status).toBe(201);
    expect(res.body.data.profile.isOnboarded).toBe(true);
  });

  it('rechaza medida de cintura fuera de rango', async () => {
    const res = await request(app)
      .post('/api/measurements')
      .set('Authorization', `Bearer ${token}`)
      .send({ measureKey: 'waist', value: 400, unit: 'cm' });
    expect(res.status).toBe(422);
  });

  it('registra una medida válida', async () => {
    const res = await request(app)
      .post('/api/measurements')
      .set('Authorization', `Bearer ${token}`)
      .send({ measureKey: 'waist', value: 85, unit: 'cm' });
    expect(res.status).toBe(201);
  });
});

describe('API - Generación de rutinas', () => {
  let token = '';

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'demo.principiante@fitbody.app', password: 'demo12345' });
    token = res.body.data.accessToken;
  });

  it('genera una rutina personalizada para el usuario demo', async () => {
    const res = await request(app)
      .post('/api/workouts/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ timeMinutes: 30, mode: 'full' });
    expect(res.status).toBe(201);
    const { plan, meta } = res.body.data;
    expect(plan.exercises.length).toBeGreaterThanOrEqual(6);
    expect(meta.confidenceLabel).toBeDefined();
  });

  it('genera rutina con modo no-idea', async () => {
    const res = await request(app)
      .post('/api/workouts/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ mode: 'no-idea' });
    expect(res.status).toBe(201);
  });

  it('permite quitar y añadir ejercicios de una rutina', async () => {
    const gen = await request(app)
      .post('/api/workouts/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ timeMinutes: 30, mode: 'full' });
    expect(gen.status).toBe(201);
    const plan = gen.body.data.plan;
    const first = plan.exercises[0];

    const catalog = await request(app).get('/api/exercises').set('Authorization', `Bearer ${token}`);
    const other = catalog.body.data.find((ex: { id: string }) => ex.id !== first.exerciseId && ex.pattern === 'core');
    expect(other).toBeDefined();

    const res = await request(app)
      .patch(`/api/workouts/${plan.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        removedExerciseIds: [first.id],
        addedExercises: [{ exerciseId: other.id, phase: 'main', sets: 3, reps: '10' }],
      });
    expect(res.status).toBe(200);
    const updated = res.body.data;
    expect(updated.exercises.length).toBe(plan.exercises.length);
    expect(updated.exercises.some((e: { exercise: { id: string } }) => e.exercise.id === other.id)).toBe(true);
    expect(updated.exercises.some((e: { id: string }) => e.id === first.id)).toBe(false);
    // El orden debe ser contiguo
    const orders = updated.exercises.map((e: { order: number }) => e.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(new Set(orders).size).toBe(orders.length);
  });

  it('la evolución de peso devuelve serie temporal', async () => {
    const res = await request(app)
      .get('/api/progress/timeseries?metric=weight&period=all')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.points.length).toBeGreaterThan(0);
  });
});
