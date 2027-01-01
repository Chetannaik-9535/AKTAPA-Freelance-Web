import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Op } from 'sequelize';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHECKOUT_FILE = path.join(__dirname, '../data/pending_checkouts.json');

const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const serializeRowToSession = (row) => {
  if (!row) return null;
  const plain = typeof row.get === 'function' ? row.get({ plain: true }) : row;
  let memberDraft = {};
  let lastFailure = null;
  try {
    memberDraft = JSON.parse(plain.memberDraftJson || '{}');
  } catch {}
  try {
    lastFailure = plain.lastFailureJson ? JSON.parse(plain.lastFailureJson) : null;
  } catch {}
  return {
    orderId: plain.orderId,
    razorpayOrderId: plain.razorpayOrderId,
    signature: plain.signature,
    feeAmount: plain.feeAmount,
    amountPaise: plain.amountPaise,
    currency: plain.currency,
    registrationType: plain.registrationType,
    cleanAadhar: plain.cleanAadhar,
    expiresAt: Number(plain.expiresAt),
    used: Boolean(plain.used),
    membershipId: plain.membershipId || undefined,
    razorpayPaymentId: plain.razorpayPaymentId || undefined,
    utrNumber: plain.utrNumber || undefined,
    completedAt: plain.completedAt ? Number(plain.completedAt) : undefined,
    lastFailure,
    memberDraft,
    createdAt: plain.createdAt ? new Date(plain.createdAt).getTime() : Date.now()
  };
};

class PendingCheckoutStore {
  constructor() {
    this.sessions = new Map();
    this.mysqlModel = null;
    this.loadFromFile();
  }

  async attachMySQLModel(model) {
    this.mysqlModel = model;
    if (!model) return;
    try {
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;
      const rows = await model.findAll({
        where: {
          expiresAt: { [Op.gt]: cutoff }
        }
      });
      for (const r of rows) {
        const session = serializeRowToSession(r);
        if (session?.orderId) {
          this.sessions.set(session.orderId, session);
        }
      }
      // Best-effort prune expired records older than 24h in background
      model.destroy({ where: { expiresAt: { [Op.lte]: cutoff } } }).catch(() => {});
    } catch (e) {
      console.warn('CheckoutStore MySQL preload skipped:', e.message);
    }
  }

  loadFromFile() {
    try {
      if (fs.existsSync(CHECKOUT_FILE)) {
        const list = JSON.parse(fs.readFileSync(CHECKOUT_FILE, 'utf-8'));
        if (Array.isArray(list)) {
          const now = Date.now();
          list.forEach((s) => {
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

  async syncToMySQL(session) {
    if (!this.mysqlModel || !session?.orderId) return;
    try {
      await this.mysqlModel.upsert({
        orderId: session.orderId,
        razorpayOrderId: session.razorpayOrderId || null,
        signature: session.signature,
        feeAmount: session.feeAmount || 200,
        amountPaise: session.amountPaise || 20000,
        currency: session.currency || 'INR',
        registrationType: session.registrationType || 'normal',
        cleanAadhar: session.cleanAadhar,
        expiresAt: session.expiresAt,
        used: Boolean(session.used),
        membershipId: session.membershipId || null,
        razorpayPaymentId: session.razorpayPaymentId || null,
        utrNumber: session.utrNumber || null,
        completedAt: session.completedAt || null,
        lastFailureJson: session.lastFailure ? JSON.stringify(session.lastFailure) : null,
        memberDraftJson: JSON.stringify(session.memberDraft || {})
      });
    } catch (e) {
      console.error('Failed to persist checkout session to MySQL:', e.message);
    }
  }

  async create(session) {
    this.sessions.set(session.orderId, session);
    this.saveToFile();
    await this.syncToMySQL(session);
    return session;
  }

  get(orderId) {
    return this.sessions.get(orderId) || null;
  }

  async getAsync(orderId) {
    const cached = this.sessions.get(orderId);
    if (cached) return cached;
    if (!this.mysqlModel || !orderId) return null;
    try {
      const row = await this.mysqlModel.findOne({ where: { orderId } });
      const hydrated = serializeRowToSession(row);
      if (hydrated) this.sessions.set(hydrated.orderId, hydrated);
      return hydrated;
    } catch {
      return null;
    }
  }

  getByRazorpayOrderId(razorpayOrderId) {
    if (!razorpayOrderId) return null;
    for (const s of this.sessions.values()) {
      if (s?.razorpayOrderId === razorpayOrderId) return s;
    }
    return null;
  }

  async getByRazorpayOrderIdAsync(razorpayOrderId) {
    const cached = this.getByRazorpayOrderId(razorpayOrderId);
    if (cached) return cached;
    if (!this.mysqlModel || !razorpayOrderId) return null;
    try {
      const row = await this.mysqlModel.findOne({ where: { razorpayOrderId } });
      const hydrated = serializeRowToSession(row);
      if (hydrated) this.sessions.set(hydrated.orderId, hydrated);
      return hydrated;
    } catch {
      return null;
    }
  }

  async updateSession(orderId, patch = {}) {
    const existing = await this.getAsync(orderId);
    if (!existing) return null;
    const updated = {
      ...existing,
      ...patch,
      updatedAt: Date.now()
    };
    this.sessions.set(orderId, updated);
    this.saveToFile();
    await this.syncToMySQL(updated);
    return updated;
  }

  async markCompleted(orderId, extra = {}) {
    const existing = await this.getAsync(orderId);
    if (!existing) return null;
    const updated = {
      ...existing,
      ...extra,
      used: true,
      completedAt: Date.now()
    };
    this.sessions.set(orderId, updated);
    this.saveToFile();
    await this.syncToMySQL(updated);
    return updated;
  }

  async delete(orderId) {
    const existed = this.sessions.delete(orderId);
    if (existed) this.saveToFile();
    if (this.mysqlModel && orderId) {
      await this.mysqlModel.destroy({ where: { orderId } }).catch(() => {});
    }
    return existed;
  }
}

export const checkoutStore = new PendingCheckoutStore();
