import { z } from 'zod';

const timeWindowSchema = z.object({
  start_min: z.number().int().min(0),
  end_min: z.number().int().min(0)
});

export const configSchema = z.object({
  env: z.object({
    network: z.string(),
    chain_id: z.number().int(),
    clob_host: z.string().url(),
    gamma_host: z.string().url(),
    ws_clob: z.string(),
    ws_rtds: z.string()
  }),
  wallet: z.object({
    signer_type: z.enum(['EOA', 'POLY_PROXY', 'POLY_GNOSIS_SAFE']),
    proxy_funder: z.string().optional(),
    safe_address: z.string().optional(),
    api_key_creds_file: z.string()
  }),
  security: z.object({
    key_vault_file: z.string(),
    key_vault_kdf_salt_file: z.string()
  }),
  entry: z.object({
    price_min: z.number().min(0).max(1),
    price_max: z.number().min(0).max(1)
  }).refine((data) => data.price_min < data.price_max, {
    message: 'price_min must be < price_max'
  }),
  pair_cap: z.object({
    early: z.number().min(0).max(1),
    mid: z.number().min(0).max(1),
    late: z.number().min(0).max(1)
  }),
  inventory: z.object({
    max_unpaired: z.number().int().nonnegative(),
    max_age: z.string()
  }),
  handover: z.object({
    soft_window: timeWindowSchema,
    hard_window: timeWindowSchema
  }),
  final: z.object({
    max_loss_per_pair: z.number().min(0),
    max_loss_total: z.number().min(0)
  }),
  merge: z.object({
    min_batch_pairs: z.number().int().positive()
  }),
  sizing: z.object({
    order_size_shares: z.number().int().positive(),
    max_pairs_active: z.number().int().positive(),
    max_usdc_in_market: z.number().positive()
  }),
  liquidity: z.object({
    depth_min_usdc_l1_l2: z.number().positive(),
    slippage_max_levels: z.number().int().positive()
  }),
  universe: z.object({
    tags_include: z.array(z.union([z.number(), z.string()])),
    closed: z.boolean(),
    limit: z.number().int().positive(),
    order: z.string(),
    ascending: z.boolean()
  }),
  gas: z.object({
    priority_strategy: z.enum(['median', 'p95', 'fixed']),
    max_gwei: z.number().positive(),
    bump_on_retry: z.boolean()
  }),
  budget: z.object({
    hourly_usdc_cap: z.number().positive()
  }),
  ops: z.object({
    health_port: z.number().int().positive(),
    log_level: z.enum(['debug', 'info', 'warn', 'error'])
  })
});

export type AppConfig = z.infer<typeof configSchema>;
