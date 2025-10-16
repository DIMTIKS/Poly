import crypto from 'node:crypto';
import process from 'node:process';
import { loadConfig } from './config/index.js';
import { StrategyEngine, type EngineDependencies, type MarketQuote } from './core/engine.js';
import { bootstrapPrivateKey } from './utils/secrets.js';
import { createLogger } from './utils/logger.js';
import { HealthServer } from './health/server.js';
import type { LossAccounting } from './state/models.js';

async function main() {
  const config = loadConfig();
  const logger = createLogger(config.ops.log_level);
  const health = new HealthServer(config);
  const start = Date.now();
  health.start(start);

  try {
    if (process.env.PRIVATE_KEY || process.env.KEYSTORE_PASSWORD) {
      bootstrapPrivateKey({
        keyVaultFile: config.security.key_vault_file,
        saltFile: config.security.key_vault_kdf_salt_file
      });
    }
  } catch (error) {
    logger.error({ err: error }, 'Failed to bootstrap private key');
  }

  const deps: EngineDependencies = {
    async fetchMarkets() {
      logger.debug('fetchMarkets placeholder invoked');
    },
    async getQuotes() {
      return mockQuotes();
    },
    async placeFirstLeg(_quote, price) {
      logger.debug({ price }, 'placeFirstLeg placeholder');
      return {
        id: cryptoRandomId(),
        side: 'YES',
        size: config.sizing.order_size_shares
      };
    },
    async placeSecondLeg(_quote, item, price) {
      logger.debug({ marketId: item.marketId, price }, 'placeSecondLeg placeholder');
      return true;
    },
    async onPairCompleted(item, weakPrice, capUsed) {
      logger.info({ marketId: item.marketId, weakPrice, capUsed }, 'Pair completed');
    },
    evaluateLossAccounting(): LossAccounting {
      return {
        forcedLossUsed: 0,
        lossPerPairLimit: config.final.max_loss_per_pair,
        lossTotalLimit: config.final.max_loss_total
      };
    }
  };

  const engine = new StrategyEngine(config, deps);

  async function loop() {
    try {
      await engine.tick(new Date());
      health.update({
        ok: true,
        phase: 'early',
        unpaired: 0,
        ready_pairs: 0,
        uptime_ms: engine.getUptimeMs(),
        rpc_ok: true,
        clob_ok: true,
        gamma_ok: true,
        ws_ok: true
      });
    } catch (err) {
      logger.error({ err }, 'Strategy tick failed');
      health.update({ ok: false, last_error: err instanceof Error ? err.message : String(err) });
    }
    setTimeout(loop, 1000);
  }

  loop();
}

function mockQuotes(): MarketQuote[] {
  const now = new Date();
  return [
    {
      marketId: 'mock-market',
      strongTokenId: 'YES_TOKEN',
      weakTokenId: 'NO_TOKEN',
      strongQuote: { bid: 0.6, ask: 0.65, timestamp: now },
      weakQuote: { bid: 0.35, ask: 0.37, timestamp: now }
    }
  ];
}

function cryptoRandomId(): string {
  return crypto.randomUUID();
}

main().catch((err) => {
  console.error('Fatal error starting engine', err);
  process.exit(1);
});
