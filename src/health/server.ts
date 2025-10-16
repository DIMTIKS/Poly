import http from 'node:http';
import type { AppConfig } from '../config/index.js';
import type { StrategyPhase } from '../core/phase.js';

export interface HealthSnapshot {
  ok: boolean;
  rpc_ok: boolean;
  clob_ok: boolean;
  gamma_ok: boolean;
  ws_ok: boolean;
  balances: Record<string, number>;
  gas: { base: number; priority: number };
  last_error?: string;
  uptime_ms: number;
  phase: StrategyPhase;
  unpaired: number;
  ready_pairs: number;
}

export class HealthServer {
  private server: http.Server | null = null;
  private snapshot: HealthSnapshot;

  constructor(private readonly config: AppConfig) {
    this.snapshot = {
      ok: true,
      rpc_ok: false,
      clob_ok: false,
      gamma_ok: false,
      ws_ok: false,
      balances: {},
      gas: { base: 0, priority: 0 },
      uptime_ms: 0,
      phase: 'early',
      unpaired: 0,
      ready_pairs: 0
    };
  }

  update(partial: Partial<HealthSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...partial };
  }

  start(startedAt: number): void {
    if (this.server) {
      return;
    }
    this.server = http.createServer((req, res) => {
      if (!req.url) {
        res.writeHead(400);
        res.end();
        return;
      }
      if (req.url.startsWith('/health')) {
        const payload = { ...this.snapshot, uptime_ms: Date.now() - startedAt };
        res.writeHead(payload.ok ? 200 : 503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(payload));
        return;
      }
      if (req.url.startsWith('/metrics')) {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end('# metrics placeholder\n');
        return;
      }
      res.writeHead(404);
      res.end();
    });
    this.server.listen(this.config.ops.health_port, '0.0.0.0');
  }

  stop(): void {
    this.server?.close();
    this.server = null;
  }
}
