import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'lifelink-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  databaseUrl: process.env.DATABASE_URL || '',
  pgDataDir: process.env.PG_DATA_DIR || path.resolve(__dirname, '../../.pgdata'),
  nodeEnv: process.env.NODE_ENV || 'development',
};
