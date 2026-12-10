import { createApp } from './app';
import { env } from './config/env';
import { initDatabase } from './db';

async function bootstrap() {
  await initDatabase();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`LifeLink API server running on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start LifeLink server:', err);
  process.exit(1);
});
