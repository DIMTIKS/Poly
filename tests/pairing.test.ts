import { describe, expect, it } from 'vitest';
import { calculateTargetWeakPrice, floorToCent, isInventoryOverloaded, shouldForcePair } from '../src/core/pairing.js';
import type { InventoryItem, LossAccounting } from '../src/state/models.js';

const ctx = {
  pairCaps: { early: 0.97, mid: 0.98, late: 0.99 },
  finalLoss: { forcedLossUsed: 0, lossPerPairLimit: 0.01, lossTotalLimit: 1 }
};

describe('pairing helpers', () => {
  it('floors to cents', () => {
    expect(floorToCent(0.123)).toBe(0.12);
  });

  it('calculates weak price respecting cap', () => {
    expect(calculateTargetWeakPrice(0.63, 'early', ctx)).toBe(0.34);
    expect(calculateTargetWeakPrice(0.63, 'mid', ctx)).toBe(0.35);
  });

  it('allows forced pairing in hard/final phases', () => {
    const loss: LossAccounting = { forcedLossUsed: 0, lossPerPairLimit: 0.01, lossTotalLimit: 1 };
    expect(shouldForcePair(0.7, 0.305, 1, 'hard', loss)).toBe(true);
    expect(shouldForcePair(0.7, 0.305, 1, 'mid', loss)).toBe(false);
  });

  it('detects overloaded inventory', () => {
    const now = new Date();
    const items: InventoryItem[] = [
      {
        id: '1',
        marketId: 'm',
        side: 'YES',
        strongCost: 0.65,
        size: 1,
        createdAt: new Date(now.getTime() - 11 * 60 * 1000),
        maxAgeMs: 10 * 60 * 1000,
        status: 'OPEN'
      }
    ];
    expect(isInventoryOverloaded(items, 5, 10 * 60 * 1000, now)).toBe(true);
  });
});
