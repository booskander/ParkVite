import { describe, it, expect } from 'vitest';
import { generatePlate } from './car.js';

describe('generatePlate', () => {
  it('returns a 3-letter / 3-digit plate separated by a dash', () => {
    for (let i = 0; i < 100; i++) {
      const plate = generatePlate();
      expect(plate).toMatch(/^[A-Z]{3}-\d{3}$/);
    }
  });

  it('returns different plates on repeated calls (probabilistic)', () => {
    const set = new Set();
    for (let i = 0; i < 50; i++) set.add(generatePlate());
    expect(set.size).toBeGreaterThan(10);
  });
});
