import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';

async function bootstrap() {
  const dbMode = await connectDatabase();
  const app = createApp();

  app.listen(env.PORT, () => {
    console.log(
      `[XO Intelligence API] Running on http://localhost:${env.PORT} (DB mode: ${dbMode})`,
    );
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
