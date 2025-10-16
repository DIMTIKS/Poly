import crypto from 'node:crypto';
import dayjs from 'dayjs';
import type { InventoryItem } from './models.js';

export class InventoryManager {
  private items: Map<string, InventoryItem> = new Map();

  constructor(private readonly maxAgeMs: number) {}

  addItem(partial: Omit<InventoryItem, 'id' | 'createdAt'> & { id?: string; createdAt?: Date }): InventoryItem {
    const id = partial.id ?? crypto.randomUUID();
    const createdAt = partial.createdAt ?? new Date();
    const item: InventoryItem = {
      ...partial,
      id,
      createdAt,
      status: partial.status ?? 'OPEN'
    } as InventoryItem;
    this.items.set(id, item);
    return item;
  }

  getOpenItems(): InventoryItem[] {
    return Array.from(this.items.values()).filter((item) => item.status === 'OPEN');
  }

  markPaired(id: string): void {
    const item = this.items.get(id);
    if (item) {
      item.status = 'PAIRED';
    }
  }

  markPairingOnly(id: string): void {
    const item = this.items.get(id);
    if (item) {
      item.status = 'PAIRING_ONLY';
    }
  }

  expireOld(now: Date): InventoryItem[] {
    const expired: InventoryItem[] = [];
    for (const item of this.items.values()) {
      const ageMs = dayjs(now).diff(item.createdAt);
      const maxAge = Math.min(this.maxAgeMs, item.maxAgeMs);
      if (ageMs > maxAge && item.status === 'OPEN') {
        item.status = 'EXPIRED';
        expired.push(item);
      }
    }
    return expired;
  }

  getAll(): InventoryItem[] {
    return Array.from(this.items.values());
  }

  remove(id: string): void {
    this.items.delete(id);
  }
}
