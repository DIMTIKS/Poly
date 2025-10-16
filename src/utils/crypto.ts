import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ALGORITHM = 'aes-256-gcm';
const KEY_LEN = 32;
const IV_LEN = 12;

export interface EncryptedPayload {
  iv: Buffer;
  authTag: Buffer;
  ciphertext: Buffer;
}

export function deriveKey(password: string, salt: Buffer): Buffer {
  return crypto.pbkdf2Sync(password, salt, 100_000, KEY_LEN, 'sha256');
}

export function encryptSecret(secret: string, password: string, saltPath: string): EncryptedPayload {
  if (!password) {
    throw new Error('Password is required to encrypt secret');
  }
  const salt = ensureSalt(saltPath);
  const key = deriveKey(password, salt);
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return { iv, authTag, ciphertext };
}

export function decryptSecret(payload: EncryptedPayload, password: string, saltPath: string): string {
  if (!password) {
    throw new Error('Password is required to decrypt secret');
  }
  const salt = ensureSalt(saltPath);
  const key = deriveKey(password, salt);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, payload.iv);
  decipher.setAuthTag(payload.authTag);
  const decrypted = Buffer.concat([decipher.update(payload.ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

export function saveEncryptedPayload(filePath: string, payload: EncryptedPayload): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const data = Buffer.concat([payload.iv, payload.authTag, payload.ciphertext]);
  fs.writeFileSync(filePath, data, { mode: 0o600 });
}

export function loadEncryptedPayload(filePath: string): EncryptedPayload | null {
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const data = fs.readFileSync(filePath);
  const iv = data.subarray(0, IV_LEN);
  const authTag = data.subarray(IV_LEN, IV_LEN + 16);
  const ciphertext = data.subarray(IV_LEN + 16);
  return { iv, authTag, ciphertext };
}

function ensureSalt(saltPath: string): Buffer {
  const dir = path.dirname(saltPath);
  fs.mkdirSync(dir, { recursive: true });
  if (fs.existsSync(saltPath)) {
    return fs.readFileSync(saltPath);
  }
  const salt = crypto.randomBytes(16);
  fs.writeFileSync(saltPath, salt, { mode: 0o600 });
  return salt;
}
