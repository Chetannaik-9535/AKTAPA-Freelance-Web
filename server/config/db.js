
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DB_FILE = path.join(__dirname, '../data/local_members.json');

// Ensure data folder exists
const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export let isUsingLocalStore = false;

// In-memory / file-backed fallback store when MongoDB is not running locally
class LocalMemberStore {
  constructor() {
    this.members = [];
    this.loadFromFile();
  }

  loadFromFile() {
    try {
      if (fs.existsSync(LOCAL_DB_FILE)) {
        const raw = fs.readFileSync(LOCAL_DB_FILE, 'utf-8');
        const list = JSON.parse(raw);
        this.members = list.map((m, idx) => ({
          _id: m._id || `mem_${idx + 1}_${(m.membershipId || '').replace(/[^a-zA-Z0-9]/g, '_')}`,
          ...m
        }));
      }
    } catch (e) {
      this.members = [];
    }
  }

  saveToFile() {
    try {
      fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(this.members, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to write to local storage file:', e.message);
    }
  }

  async create(data) {
    const newDoc = {
      _id: 'mem_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      issuedDate: new Date().toISOString(),
      status: 'active',
      ...data
    };
    this.members.unshift(newDoc);
    this.saveToFile();
    return newDoc;
  }

  async findOne(query) {
    return this.members.find(m => {
      for (const [key, val] of Object.entries(query)) {
        if (key === 'membershipId' && m.membershipId?.toLowerCase() === String(val).toLowerCase()) return true;
        if (key === '_id' && m._id === val) return true;
        if (m[key] !== val) return false;
      }
      return true;
    }) || null;
  }

  async findByAadhar(aadhar) {
    const normalized = String(aadhar || '').replace(/\D/g, '');
    if (normalized.length !== 12) return null;
    return (
      this.members.find((m) => {
        const stored = String(m.aadharNumber || m.aadhar || '').replace(/\D/g, '');
        return stored.length === 12 && stored === normalized;
      }) || null
    );
  }

  async findByUtr(utrNumber) {
    const normalized = String(utrNumber || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!normalized) return null;
    return (
      this.members.find((m) => {
        const stored = String(m.utrNumber || '').trim().toUpperCase().replace(/\s+/g, '');
        return stored && stored === normalized;
      }) || null
    );
  }

  async findByRazorpayPaymentId(paymentId) {
    const clean = String(paymentId || '').trim();
    if (!clean) return null;
    return (
      this.members.find(
        (m) => m.razorpayPaymentId === clean || m.utrNumber === clean.toUpperCase()
      ) || null
    );
  }

  async findById(id) {
    return this.members.find(m => m._id === id || m.id === id) || null;
  }

  async findByIdAndUpdate(id, update, options = {}) {
    const idx = this.members.findIndex(
      (m) =>
        m._id === id ||
        m.id === id ||
        (m.membershipId && m.membershipId.toLowerCase() === String(id).toLowerCase())
    );
    if (idx === -1) return null;
    const target = this.members[idx];
    const updated = {
      ...target,
      ...(update.$set || update),
      updatedAt: new Date().toISOString()
    };
    this.members[idx] = updated;
    this.saveToFile();
    return updated;
  }

  async findByIdAndDelete(id) {
    const idx = this.members.findIndex(m => m._id === id || m.id === id || m.membershipId === id);
    if (idx === -1) return null;
    const deleted = this.members.splice(idx, 1)[0];
    this.saveToFile();
    return deleted;
  }

  async find(filter = {}) {
    let result = [...this.members];

    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(m =>
        m.fullName?.toLowerCase().includes(q) ||
        m.phone?.includes(q) ||
        m.membershipId?.toLowerCase().includes(q) ||
        m.district?.toLowerCase().includes(q)
      );
    }

    if (filter.district && filter.district !== 'all') {
      result = result.filter(m => m.district?.toLowerCase() === filter.district.toLowerCase());
    }

    if (filter.profession && filter.profession !== 'all') {
      result = result.filter(m => m.profession === filter.profession);
    }

    if (filter.bloodGroup && filter.bloodGroup !== 'all') {
      result = result.filter(m => m.bloodGroup === filter.bloodGroup);
    }

    if (filter.status && filter.status !== 'all') {
      result = result.filter(m => m.status === filter.status);
    }

    return {
      sort: () => ({
        skip: (skip) => ({
          limit: (limit) => result.slice(skip, skip + limit)
        })
      }),
      exec: async () => result,
      toArray: () => result
    };
  }

  async countDocuments(filter = {}) {
    const queryResult = await this.find(filter);
    return queryResult.toArray().length;
  }

  getAll() {
    return this.members;
  }

  seedIfEmpty(seedList) {
    if (this.members.length === 0 && seedList && seedList.length > 0) {
      this.members = [...seedList];
      this.saveToFile();
      console.log(`🌱 Seeded ${seedList.length} members into local store.`);
    }
  }
}

export const localStore = new LocalMemberStore();

export const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/aktapa_db';

  try {
    mongoose.set('strictQuery', false);
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 2500 // Quick timeout to fallback cleanly if mongo daemon is offline
    });
    console.log(`✅ MongoDB Connected successfully: ${conn.connection.host}`);
    isUsingLocalStore = false;
    return conn;
  } catch (error) {
    console.warn(`⚠️  MongoDB Connection failed (${error.message}).`);
    console.log('🔄 Switching to High-Availability Local JSON Store (Seamless Fallback).');
    isUsingLocalStore = true;
    return null;
  }
};
