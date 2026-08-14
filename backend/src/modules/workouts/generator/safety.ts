import { HEALTH_CONDITIONS } from '../../../lib/constants';
import type { HealthCondition } from '@prisma/client';
import type { SafetyRules } from './types';

const CONDITION_PATTERNS: Record<string, string[]> = {
  injury: ['all'],
  pain_current: ['all'],
  joint_issues: ['squat', 'lunge'],
  back_issues: ['hinge', 'squat', 'carry'],
  knee_issues: ['squat', 'lunge'],
  shoulder_issues: ['push', 'shoulder'],
  cardiovascular: ['cardio'],
  respiratory: ['cardio'],
  recent_surgery: ['all'],
  pregnancy: ['core', 'balance'],
  postpartum: ['core', 'balance'],
  osteoporosis: ['hinge', 'squat'],
  hypertension: ['carry'],
  diabetes: [],
  other: ['all'],
};

const CONDITION_TYPE_EXCLUSIONS: Record<string, string[]> = {
  cardiovascular: ['cardio'],
  respiratory: ['cardio'],
  pregnancy: ['cardio'],
  postpartum: ['cardio'],
  osteoporosis: ['cardio'],
};

const CONDITION_DIFFICULTY_CAP: Record<string, number> = {
  injury: 3,
  pain_current: 3,
  recent_surgery: 2,
  pregnancy: 2,
  postpartum: 2,
  osteoporosis: 2,
  joint_issues: 3,
  knee_issues: 3,
  back_issues: 3,
  shoulder_issues: 3,
  hypertension: 3,
  cardiovascular: 3,
  respiratory: 3,
};

export function buildSafetyRules(conditions: HealthCondition[]): SafetyRules {
  const excludedPatterns = new Set<string>();
  const excludedTypes = new Set<string>();
  const reasons: string[] = [];
  let maxDifficulty = 5;
  let excludeImpact = false;
  const excludeEquipment = new Set<string>();

  const conditionKeys = conditions.map((c) => c.conditionKey);
  const hasRestriction = conditionKeys.length > 0;

  if (!hasRestriction) {
    return {
      excludedPatterns,
      excludedTypes,
      maxDifficulty,
      excludeImpact,
      excludeEquipment,
      reasons,
    };
  }

  for (const key of conditionKeys) {
    const label = HEALTH_CONDITIONS.find((c) => c.value === key)?.label ?? key;
    const patterns = CONDITION_PATTERNS[key] ?? [];
    if (patterns.includes('all')) {
      // "all" implica restricción general: bajar dificultad e impedir impacto alto
      excludeImpact = true;
      maxDifficulty = Math.min(maxDifficulty, CONDITION_DIFFICULTY_CAP[key] ?? 3);
      reasons.push(`${label}: se limitan ejercicios de alta dificultad e impacto.`);
    } else {
      for (const p of patterns) excludedPatterns.add(p);
      if (patterns.length) {
        reasons.push(`${label}: se excluyen ${patterns.join(', ')}.`);
      }
      maxDifficulty = Math.min(maxDifficulty, CONDITION_DIFFICULTY_CAP[key] ?? 5);
    }
    for (const t of CONDITION_TYPE_EXCLUSIONS[key] ?? []) excludedTypes.add(t);
    const cap = CONDITION_DIFFICULTY_CAP[key];
    if (cap) maxDifficulty = Math.min(maxDifficulty, cap);
  }

  return {
    excludedPatterns,
    excludedTypes,
    maxDifficulty,
    excludeImpact,
    excludeEquipment,
    reasons,
  };
}
