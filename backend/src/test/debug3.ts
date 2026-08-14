process.env.DATABASE_URL = 'file:./test.db';
process.env.NODE_ENV = 'test';
import { registerSchema } from '../modules/auth/auth.schema';
import { onboardSchema } from '../modules/profile/profile.schema';

const r1 = registerSchema.safeParse({ body: { name: 'X', email: 'a@b.com', password: '123' } });
console.log('registerSchema weak password result:', r1.success, r1.success ? '' : r1.error.issues.map((i) => i.message).join('|'));

const r2 = onboardSchema.safeParse({
  body: {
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
  },
});
console.log('onboardSchema height900 result:', r2.success, r2.success ? '' : r2.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('|'));
if (r2.success) console.log('birthDate type:', typeof (r2.data.body as { birthDate: unknown }).birthDate, (r2.data.body as { birthDate: Date }).birthDate);
