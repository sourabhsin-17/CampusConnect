import { execSync } from 'child_process';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createApp } from './server/app.ts';
import { env, validateProductionEnv } from './server/config/env.ts';
import { prisma } from './server/config/prisma.ts';

async function ensureLocalDevDatabase() {
  if (env.NODE_ENV !== 'development' || !env.DATABASE_URL.startsWith('file:')) {
    return;
  }

  let needsMigration = false;
  try {
    const userCount = await prisma.user.count();
    if (userCount === 0) {
      console.log('Local SQLite database has no users; seeding sample campus data...');
      execSync('npx tsx prisma/seed.ts', { stdio: 'inherit' });
    }
    return;
  } catch {
    needsMigration = true;
  }

  if (needsMigration) {
    console.log('Initializing local SQLite database schema and seed data...');
    execSync('npx prisma migrate deploy', { stdio: 'inherit' });
    const userCount = await prisma.user.count();
    if (userCount === 0) {
      execSync('npx tsx prisma/seed.ts', { stdio: 'inherit' });
    }
  }
}

async function startServer() {
  validateProductionEnv();
  await ensureLocalDevDatabase();
  const app = createApp();
  const isProduction = env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    }
  }

  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`CampusConnect server running on http://0.0.0.0:${env.PORT} (${env.NODE_ENV})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CampusConnect server:', err);
  process.exit(1);
});
