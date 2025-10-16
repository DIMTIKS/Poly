import { describe, expect, it } from 'vitest';
import { getPhase, phaseAllowsNewFirsts } from '../src/core/phase.js';

const handover = {
  soft_window: { start_min: 15, end_min: 10 },
  hard_window: { start_min: 10, end_min: 5 }
};

describe('phase detection', () => {
  it('returns early for first 30 minutes', () => {
    const phase = getPhase(new Date('2024-01-01T00:10:00Z'), handover);
    expect(phase).toBe('early');
  });

  it('returns mid for 30-45 minutes', () => {
    const phase = getPhase(new Date('2024-01-01T00:35:00Z'), handover);
    expect(phase).toBe('mid');
  });

  it('transitions to soft, hard, final in final quarter', () => {
    expect(getPhase(new Date('2024-01-01T00:47:00Z'), handover)).toBe('soft');
    expect(getPhase(new Date('2024-01-01T00:52:00Z'), handover)).toBe('hard');
    expect(getPhase(new Date('2024-01-01T00:57:00Z'), handover)).toBe('final');
  });

  it('allows new first legs only in early/mid/late', () => {
    expect(phaseAllowsNewFirsts('early')).toBe(true);
    expect(phaseAllowsNewFirsts('mid')).toBe(true);
    expect(phaseAllowsNewFirsts('late')).toBe(true);
    expect(phaseAllowsNewFirsts('soft')).toBe(false);
  });
});
