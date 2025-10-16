import { describe, expect, it } from 'vitest';
import { durationStringToMs } from '../src/utils/time.js';

describe('durationStringToMs', () => {
  it('parses minutes', () => {
    expect(durationStringToMs('10m')).toBe(600000);
  });

  it('throws on invalid input', () => {
    expect(() => durationStringToMs('abc')).toThrowError();
  });
});
