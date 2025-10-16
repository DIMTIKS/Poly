import { StrategyPhase } from './phase.js';
import type { InventoryItem, LossAccounting } from '../state/models.js';

export interface PairingContext {
  pairCaps: {
    early: number;
    mid: number;
    late: number;
  };
  finalLoss: LossAccounting;
}

export function getCapForPhase(phase: StrategyPhase, caps: PairingContext['pairCaps']): number {
  switch (phase) {
    case 'early':
      return caps.early;
    case 'mid':
      return caps.mid;
    default:
      return caps.late;
  }
}

export function floorToCent(value: number): number {
  return Math.floor(value * 100) / 100;
}

export function calculateTargetWeakPrice(strongCost: number, phase: StrategyPhase, ctx: PairingContext): number {
  const cap = getCapForPhase(phase, ctx.pairCaps);
  return Math.max(0, floorToCent(cap - strongCost));
}

export function shouldForcePair(
  strongCost: number,
  candidatePrice: number,
  size: number,
  phase: StrategyPhase,
  loss: LossAccounting
): boolean {
  if (phase === 'hard' || phase === 'final') {
    const lossPerPair = strongCost + candidatePrice - 1;
    if (lossPerPair <= loss.lossPerPairLimit && loss.forcedLossUsed + lossPerPair * size <= loss.lossTotalLimit) {
      return true;
    }
  }
  return false;
}

export function isInventoryOverloaded(inventory: InventoryItem[], maxUnpaired: number, maxAgeMs: number, now: Date): boolean {
  if (inventory.length >= maxUnpaired) {
    return true;
  }
  return inventory.some((item) => now.getTime() - item.createdAt.getTime() > Math.min(maxAgeMs, item.maxAgeMs));
}
