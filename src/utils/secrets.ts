import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import pino from 'pino';
import { decryptSecret, encryptSecret, loadEncryptedPayload, saveEncryptedPayload } from './crypto.js';

export interface SecretBootstrapOptions {
  keyVaultFile: string;
  saltFile: string;
  envVar?: string;
  passwordEnvVar?: string;
}

const log = pino({ name: 'secrets' });

export function bootstrapPrivateKey(options: SecretBootstrapOptions): string {
  const { keyVaultFile, saltFile, envVar = 'PRIVATE_KEY', passwordEnvVar = 'KEYSTORE_PASSWORD' } = options;
  const password = process.env[passwordEnvVar];
  const existing = loadEncryptedPayload(keyVaultFile);
  if (existing) {
    if (!password) {
      throw new Error(`${passwordEnvVar} must be set to decrypt private key`);
    }
    return decryptSecret(existing, password, saltFile);
  }

  const pk = process.env[envVar];
  if (!pk) {
    throw new Error(`Missing ${envVar} for initial bootstrap`);
  }
  if (!password) {
    throw new Error(`Missing ${passwordEnvVar} for key encryption`);
  }
  const payload = encryptSecret(pk, password, saltFile);
  saveEncryptedPayload(keyVaultFile, payload);
  log.info('Private Key secured, please remove it from ENV.');
  delete process.env[envVar];
  return pk;
}

export function ensureApiCredentials(filePath: string, creds: Record<string, string>): void {
  if (fs.existsSync(filePath)) {
    return;
  }
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(creds, null, 2), { mode: 0o600 });
}
