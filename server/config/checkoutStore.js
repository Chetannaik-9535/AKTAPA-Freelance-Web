import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHECKOUT_FILE = path.join(__dirname, '../data/pending_checkouts.json');

const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

class PendingCheckoutStore {
  constructor() {
    this.sessions = new Map();
    this.loadFromFile();
  }

  loadFromFile() {
    try {
      if (fs.existsSync(CHECKOUT_FILE)) {
        const list = JSON.parse(fs.readFileSync(CHECKOUT_FILE, 'utf-8'));
        if (Array.isArray(list)) {
          const now = Date.now();
          list.forEach((s) => {
            // Retain active/unexpired or recently completed records (for safe idempotency checks)
            if (s?.orderId && (!s.expiresAt || s.expiresAt > now - 24 * 60 * 60 * 1000)) {
              this.sessions.set(s.orderId, s);
            }
          });
        }
      }
    } catch {
      this.sessions = new Map();
    }
  }

  saveToFile() {
    try {
      const now = Date.now();
      const pruned = Array.from(this.sessions.values()).filter(
        (s) => !s.expiresAt || s.expiresAt > now - 24 * 60 * 60 * 1000
      );
      fs.writeFileSync(CHECKOUT_FILE, JSON.stringify(pruned, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to persist pending checkouts:', e.message);
    }
  }

  create(session) {
    this.sessions.set(session.orderId, session);
    this.saveToFile();
    return session;
  }

  get(orderId) {
    return this.sessions.get(orderId) || null;
  }

  getByRazorpayOrderId(razorpayOrderId) {
    if (!razorpayOrderId) return null;
    for (const s of this.sessions.values()) {
      if (s?.razorpayOrderId === razorpayOrderId) return s;
    }
    return null;
  }

  updateSession(orderId, patch = {}) {
    const existing = this.sessions.get(orderId);
    if (!existing) return null;
    const updated = {
      ...existing,
      ...patch,
      updatedAt: Date.now()
    };
    this.sessions.set(orderId, updated);
    this.saveToFile();
    return updated;
  }

  markCompleted(orderId, extra = {}) {
    const existing = this.sessions.get(orderId);
    if (!existing) return null;
    const updated = {
      ...existing,
      ...extra,
      used: true,
      completedAt: Date.now()
    };
    this.sessions.set(orderId, updated);
    this.saveToFile();
    return updated;
  }

  delete(orderId) {
    const existed = this.sessions.delete(orderId);
    if (existed) this.saveToFile();
    return existed;
  }
}

export const checkoutStore = new PendingCheckoutStore();
