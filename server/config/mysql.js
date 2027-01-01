import { Sequelize } from 'sequelize';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { defineMemberModel, defineCheckoutSessionModel } from '../models/MemberSequelize.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

let sequelize = null;
let MemberModel = null;
let CheckoutSessionModel = null;
let lastMySqlError = '';

const resolveMysqlHost = () => {
  const raw = (process.env.MYSQL_HOST || '127.0.0.1').trim();
  // Node 17+ resolves 'localhost' to IPv6 ::1 which fails on Hostinger MySQL (IPv4 only)
  return raw === 'localhost' ? '127.0.0.1' : raw;
};

export const initMySQL = async () => {
  try {
    const dbName = (process.env.MYSQL_DB || 'aktapa_db').trim();
    const dbUser = (process.env.MYSQL_USER || 'root').trim();
    const dbPass = process.env.MYSQL_PASSWORD || '';
    const dbHost = resolveMysqlHost();
    const dbPort = Number(process.env.MYSQL_PORT) || 3306;

    sequelize = new Sequelize(dbName, dbUser, dbPass, {
      host: dbHost,
      port: dbPort,
      dialect: 'mysql',
      logging: false,
      dialectOptions: {
        charset: 'utf8mb4',
        connectTimeout: 10000
      },
      define: {
        charset: 'utf8mb4',
        collate: 'utf8mb4_unicode_ci'
      },
      pool: {
        max: 10,
        min: 0,
        acquire: 30000,
        idle: 10000
      }
    });

    await sequelize.authenticate();
    console.log(`✅ Connected to MySQL Database (${dbUser}@${dbHost}:${dbPort}/${dbName})`);

    MemberModel = defineMemberModel(sequelize);
    CheckoutSessionModel = defineCheckoutSessionModel(sequelize);

    const syncOptions = process.env.MYSQL_SYNC_ALTER === 'true' ? { alter: true } : undefined;
    await sequelize.sync(syncOptions);
    console.log('✅ MySQL tables synchronized (members, checkout_sessions).');

    lastMySqlError = '';
    return { sequelize, MemberModel, CheckoutSessionModel };
  } catch (error) {
    lastMySqlError = error.message;
    console.warn('⚠️  MySQL connection error:', error.message);
    sequelize = null;
    MemberModel = null;
    CheckoutSessionModel = null;
    return null;
  }
};

export const getMySQLMember = () => MemberModel;
export const getMySQLCheckoutSession = () => CheckoutSessionModel;
export const getLastMySqlError = () => lastMySqlError;
export const isMySQLConnected = () => Boolean(MemberModel);
export default sequelize;
