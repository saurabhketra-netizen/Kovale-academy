import cors from 'cors';
import express, { type Request } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { env } from './server/config/env.ts';
import { apiLimiter, corsOptions, securityHeaders } from './server/middleware/security.ts';
import { errorHandler } from './server/middleware/errorHandler.ts';
import { apiRouter } from './server/routes/api.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(securityHeaders);
  app.use(cors(corsOptions));

  // Capture raw body for Razorpay webhook HMAC verification
  app.use(
    express.json({
      limit: '1mb',
      verify: (req: Request & { rawBody?: Buffer }, _res, buf) => {
        if (req.originalUrl?.startsWith('/api/payments/webhook')) {
          req.rawBody = Buffer.from(buf);
        }
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.use('/api', apiLimiter, apiRouter);
  app.use('/api', errorHandler);

  if (!env.isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const resolvedDist = fs.existsSync(distDir) ? distDir : path.resolve(__dirname);
    app.use(express.static(resolvedDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(resolvedDist, 'index.html'));
    });
  }

  return app;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  createApp()
    .then((app) => {
      app.listen(env.port, '0.0.0.0', () => {
        console.log(`Kovale Academy server listening on http://localhost:${env.port}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
