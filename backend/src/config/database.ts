import { Sequelize } from 'sequelize';
import { env } from './env';

export const databaseUrl = env.DATABASE_URL;

// Sequelize does not translate `sslmode=require` from the URL into pg options,
// so enable TLS explicitly for any remote database (e.g. Neon, RDS).
const isLocal = /@(localhost|127\.0\.0\.1|db)[:/]/.test(databaseUrl) || !databaseUrl.includes('@');
const requiresSsl = !isLocal || /sslmode=require/.test(databaseUrl);

export const sequelize = new Sequelize(databaseUrl, {
  dialect: 'postgres',
  logging: false,
  dialectOptions: requiresSsl ? { ssl: { require: true, rejectUnauthorized: true } } : {},
  pool: { max: 10, min: 0, idle: 10_000, acquire: 30_000 },
  define: {
    underscored: true,
  },
});
