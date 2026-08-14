import { describe, expect, it } from 'vitest';
import {
  cmToIn,
  inToCm,
  kgToLb,
  lbToKg,
  convertLength,
  convertWeight,
  toCm,
  toKg,
  bmi,
  bmiCategory,
} from '../lib/units';

describe('Conversiones de unidades', () => {
  it('cm a pulgadas y viceversa', () => {
    expect(cmToIn(2.54)).toBeCloseTo(1, 5);
    expect(inToCm(1)).toBeCloseTo(2.54, 5);
    expect(convertLength(100, 'cm', 'in')).toBeCloseTo(39.4, 1);
    expect(convertLength(39.4, 'in', 'cm')).toBeCloseTo(100, 0);
  });

  it('kg a lb y viceversa', () => {
    expect(kgToLb(1)).toBeCloseTo(2.2046, 3);
    expect(lbToKg(1)).toBeCloseTo(0.4536, 3);
    expect(convertWeight(70, 'kg', 'lb')).toBeCloseTo(154.3, 1);
  });

  it('conversiones idénticas no cambian el valor', () => {
    expect(convertLength(50, 'cm', 'cm')).toBe(50);
    expect(convertWeight(80, 'kg', 'kg')).toBe(80);
  });

  it('toCm / toKg convierten al canónico', () => {
    expect(toCm(10, 'in')).toBeCloseTo(25.4, 1);
    expect(toKg(100, 'lb')).toBeCloseTo(45.4, 1);
  });
});

describe('IMC', () => {
  it('calcula IMC correctamente', () => {
    expect(bmi(70, 175)).toBeCloseTo(22.9, 1);
    expect(bmiCategory(22.9)).toBe('Peso normal');
    expect(bmiCategory(27)).toBe('Sobrepeso');
  });

  it('maneja entradas inválidas sin reventar', () => {
    expect(bmi(0, 175)).toBe(0);
    expect(bmi(70, 0)).toBe(0);
  });
});
