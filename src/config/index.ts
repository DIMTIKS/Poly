import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import { config as loadEnv } from 'dotenv';
import YAML from 'yaml';
import { configSchema, type AppConfig } from './schema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

loadEnv();

function resolveConfigPath(): string {
  const explicit = process.env.CONFIG_PATH;
  if (explicit) {
    return path.resolve(explicit);
  }
  return path.resolve(__dirname, '../../config/config.default.yaml');
}

export function loadConfig(): AppConfig {
  const configPath = resolveConfigPath();
  if (!fs.existsSync(configPath)) {
    throw new Error(`Config file not found at ${configPath}`);
  }
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = YAML.parse(raw, { merge: true });
  const result = configSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`Invalid config file: ${result.error.message}`);
  }
  return result.data;
}

export type { AppConfig } from './schema.js';
