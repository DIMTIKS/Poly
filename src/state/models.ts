export type Side = 'YES' | 'NO';

export interface MarketInfo {
  marketId: string;
  eventId: string;
  slug: string;
  conditionId: string;
  yesTokenId: string;
  noTokenId: string;
  enableOrderBook: boolean;
  orderPriceMinTickSize: number;
  orderMinSize: number;
  bestBid?: number;
  bestAsk?: number;
  updatedAt: Date;
}

export interface InventoryItem {
  id: string;
  marketId: string;
  side: Side;
  strongCost: number;
  size: number;
  createdAt: Date;
  maxAgeMs: number;
  status: 'OPEN' | 'PAIRING_ONLY' | 'EXPIRED' | 'PAIRED';
  notes?: string;
}

export interface PairRecord {
  id: string;
  marketId: string;
  strongSide: Side;
  strongCost: number;
  weakSide: Side;
  weakCost: number;
  size: number;
  capUsed: number;
  pnlGross: number;
  gasEstimate?: number;
  readyAt: Date;
}

export interface RuntimeMetrics {
  hourBucket: string;
  avgPnlPerPair: number;
  forcedLossUsed: number;
  usedUsdc: number;
  unpairedCount: number;
  readyPairsCount: number;
  lastPhase: string;
  errors: number;
}

export interface LossAccounting {
  forcedLossUsed: number;
  lossPerPairLimit: number;
  lossTotalLimit: number;
}
