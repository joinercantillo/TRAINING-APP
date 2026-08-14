// Conversión de unidades: métrico (kg/cm) e imperial (lb/in)

const CM_PER_INCH = 2.54;
const KG_PER_LB = 0.45359237;

export type LengthUnit = 'cm' | 'in';
export type WeightUnit = 'kg' | 'lb';

export const cmToIn = (cm: number) => cm / CM_PER_INCH;
export const inToCm = (inch: number) => inch * CM_PER_INCH;
export const kgToLb = (kg: number) => kg / KG_PER_LB;
export const lbToKg = (lb: number) => lb * KG_PER_LB;

export const round = (n: number, decimals = 1) => {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
};

export function convertLength(value: number, from: LengthUnit, to: LengthUnit): number {
  if (from === to) return value;
  return from === 'cm' ? round(cmToIn(value)) : round(inToCm(value));
}

export function convertWeight(value: number, from: WeightUnit, to: WeightUnit): number {
  if (from === to) return value;
  return from === 'kg' ? round(kgToLb(value)) : round(lbToKg(value));
}

export function toCm(value: number, unit: LengthUnit): number {
  return unit === 'cm' ? value : inToCm(value);
}

export function toKg(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : lbToKg(value);
}

export function bmi(weightKg: number, heightCm: number): number {
  if (weightKg <= 0 || heightCm <= 0) return 0;
  const m = heightCm / 100;
  return round(weightKg / (m * m), 1);
}

export function bmiCategory(bmiValue: number): string {
  if (bmiValue < 18.5) return 'Bajo peso';
  if (bmiValue < 25) return 'Peso normal';
  if (bmiValue < 30) return 'Sobrepeso';
  return 'Obesidad';
}

export const weightChange = (current: number, previous: number) => round(current - previous, 1);
