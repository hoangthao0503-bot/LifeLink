import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/auth.routes';
import campaignsRoutes from './routes/campaigns.routes';
import donorsRoutes from './routes/donors.routes';
import medicalRoutes from './routes/medical.routes';
import inventoryRoutes from './routes/inventory.routes';
import requestsRoutes from './routes/requests.routes';
import adminRoutes from './routes/admin.routes';
import publicRoutes from './routes/public.routes';
import { errorHandler } from './middleware/errorHandler';
import { getStorageMode, query } from './db';
import { asyncHandler } from './utils/asyncHandler';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());

  app.get(
    '/api/health',
    asyncHandler(async (_req, res) => {
      await query('SELECT 1');
      const storage = getStorageMode();
      res.json({
        status: 'ok',
        service: 'lifelink-api',
        storage: storage.mode,
        persistent: storage.persistent,
      });
    })
  );

  app.use('/api/public', publicRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/campaigns', campaignsRoutes);
  app.use('/api/donors', donorsRoutes);
  app.use('/api/medical', medicalRoutes);
  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/requests', requestsRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(errorHandler);
  return app;
}
