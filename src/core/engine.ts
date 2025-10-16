import { type AppConfig } from '../config/index.js';
import { type StrategyPhase, getPhase, phaseAllowsNewFirsts } from './phase.js';
import { calculateTargetWeakPrice, isInventoryOverloaded, shouldForcePair } from './pairing.js';
import { InventoryManager } from '../state/inventory.js';
import type { InventoryItem, LossAccounting, Side } from '../state/models.js';
import { durationStringToMs } from '../utils/time.js';
import { createLogger } from '../utils/logger.js';

export interface Quote {
  bid: number | null;
  ask: number | null;
  timestamp: Date;
}

export interface MarketQuote {
  marketId: string;
  strongTokenId: string;
  weakTokenId: string;
  strongQuote: Quote;
  weakQuote: Quote;
}

export interface FirstLegResult {
  side: Side;
  size: number;
  id?: string;
}

export interface EngineDependencies {
  fetchMarkets: () => Promise<void>;
  getQuotes: () => Promise<MarketQuote[]>;
  placeFirstLeg: (quote: MarketQuote, price: number) => Promise<FirstLegResult | null>;
  placeSecondLeg: (quote: MarketQuote, inventory: InventoryItem, price: number) => Promise<boolean>;
  onPairCompleted: (item: InventoryItem, weakPrice: number, capUsed: number) => Promise<void>;
  evaluateLossAccounting: () => LossAccounting;
}

export class StrategyEngine {
  private readonly log = createLogger(this.config.ops.log_level);
  private readonly inventory: InventoryManager;
  private readonly maxAgeMs: number;
  private readonly startTime = Date.now();
  private pairingOnly = false;

  constructor(private readonly config: AppConfig, private readonly deps: EngineDependencies) {
    this.maxAgeMs = durationStringToMs(config.inventory.max_age);
    this.inventory = new InventoryManager(this.maxAgeMs);
  }

  async tick(now = new Date()): Promise<void> {
    await this.deps.fetchMarkets();
    const quotes = await this.deps.getQuotes();

    const phase = getPhase(now, this.config.handover);
    this.pairingOnly = this.shouldEnterPairingOnly(now);

    if (!this.pairingOnly && phaseAllowsNewFirsts(phase)) {
      await this.tryEnterFirstLeg(quotes, phase);
    }

    await this.tryPairWeakLegs(quotes, phase);

    this.log.debug({ phase, pairingOnly: this.pairingOnly }, 'tick complete');
  }

  private shouldEnterPairingOnly(now: Date): boolean {
    const openInventory = this.inventory.getOpenItems();
    const overloaded = isInventoryOverloaded(openInventory, this.config.inventory.max_unpaired, this.maxAgeMs, now);
    if (overloaded && !this.pairingOnly) {
      this.log.warn({ count: openInventory.length }, 'Switching to pairing-only mode');
    }
    return overloaded;
  }

  private async tryEnterFirstLeg(quotes: MarketQuote[], phase: StrategyPhase): Promise<void> {
    for (const quote of quotes) {
      const strongAsk = quote.strongQuote.ask;
      if (strongAsk == null) {
        continue;
      }
      if (strongAsk < this.config.entry.price_min || strongAsk > this.config.entry.price_max) {
        continue;
      }
      const result = await this.deps.placeFirstLeg(quote, strongAsk);
      if (result) {
        this.inventory.addItem({
          id: result.id,
          marketId: quote.marketId,
          side: result.side,
          strongCost: strongAsk,
          size: result.size,
          maxAgeMs: this.maxAgeMs,
          status: 'OPEN'
        });
        this.log.info({ marketId: quote.marketId, price: strongAsk, phase }, 'Placed first leg');
      }
    }
  }

  private async tryPairWeakLegs(quotes: MarketQuote[], phase: StrategyPhase): Promise<void> {
    const lossAccounting = this.deps.evaluateLossAccounting();
    for (const item of this.inventory.getOpenItems()) {
      const quote = quotes.find((q) => q.marketId === item.marketId);
      if (!quote) {
        continue;
      }
      const target = calculateTargetWeakPrice(item.strongCost, phase, {
        pairCaps: this.config.pair_cap,
        finalLoss: lossAccounting
      });
      const weakAsk = quote.weakQuote.ask;
      if (weakAsk == null) {
        continue;
      }
      const capUsed = item.strongCost + weakAsk;
      const withinCap = weakAsk <= target;
      const canForce = shouldForcePair(item.strongCost, weakAsk, item.size, phase, lossAccounting);
      if (!withinCap && !canForce) {
        continue;
      }
      const paired = await this.deps.placeSecondLeg(quote, item, weakAsk);
      if (paired) {
        this.inventory.markPaired(item.id);
        await this.deps.onPairCompleted(item, weakAsk, capUsed);
        this.log.info({ marketId: quote.marketId, weakAsk, capUsed }, 'Paired inventory');
      }
    }
  }

  getUptimeMs(): number {
    return Date.now() - this.startTime;
  }
}
