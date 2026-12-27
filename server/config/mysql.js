import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';
import { defineMemberModel } from '../models/MemberSequelize.js';

dotenv.config();

let sequelize = null;
let MemberModel = null;

export const initMySQL = async () => {
  try {
    sequelize = new Sequelize(
      process.env.MYSQL_DB || 'aktapa_db',
      process.env.MYSQL_USER || 'root',
      process.env.MYSQL_PASSWORD || '',
      {
        host: process.env.MYSQL_HOST || 'localhost',
        port: process.env.MYSQL_PORT || 3306,
        dialect: 'mysql',
        logging: false,
        pool: {
          max: 10,
          min: 0,
          acquire: 30000,
          idle: 10000
        }
      }
    );

    await sequelize.authenticate();
    console.log('✅ Connected to MySQL Database via Sequelize.');

    MemberModel = defineMemberModel(sequelize);
    await sequelize.sync({ alter: true });
    console.log('✅ MySQL tables synchronized.');

    return { sequelize, MemberModel };
  } catch (error) {
    console.warn('⚠️  MySQL connection error:', error.message);
    return null;
  }
};

export const getMySQLMember = () => MemberModel;
export default sequelize;
