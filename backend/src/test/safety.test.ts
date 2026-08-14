import { describe, expect, it } from 'vitest';
import { buildSafetyRules } from '../modules/workouts/generator/safety';

const condition = (conditionKey: string) => ({ conditionKey } as never);

describe('Reglas de seguridad', () => {
  it('sin condiciones no excluye nada', () => {
    const rules = buildSafetyRules([]);
    expect(rules.excludedPatterns.size).toBe(0);
    expect(rules.maxDifficulty).toBe(5);
    expect(rules.excludeImpact).toBe(false);
  });

  it('problemas de rodilla excluyen squat y lunge', () => {
    const rules = buildSafetyRules([condition('knee_issues')]);
    expect(rules.excludedPatterns.has('squat')).toBe(true);
    expect(rules.excludedPatterns.has('lunge')).toBe(true);
  });

  it('problemas de espalda excluyen hinge y squat', () => {
    const rules = buildSafetyRules([condition('back_issues')]);
    expect(rules.excludedPatterns.has('hinge')).toBe(true);
    expect(rules.excludedPatterns.has('squat')).toBe(true);
  });

  it('problemas de hombro excluyen push', () => {
    const rules = buildSafetyRules([condition('shoulder_issues')]);
    expect(rules.excludedPatterns.has('push')).toBe(true);
  });

  it('lesión limita dificultad máxima', () => {
    const rules = buildSafetyRules([condition('injury')]);
    expect(rules.maxDifficulty).toBe(3);
  });

  it('embarazo limita dificultad y excluye core', () => {
    const rules = buildSafetyRules([condition('pregnancy')]);
    expect(rules.maxDifficulty).toBe(2);
    expect(rules.excludedPatterns.has('core')).toBe(true);
  });

  it('cardiovascular excluye tipo cardio', () => {
    const rules = buildSafetyRules([condition('cardiovascular')]);
    expect(rules.excludedTypes.has('cardio')).toBe(true);
  });
});
