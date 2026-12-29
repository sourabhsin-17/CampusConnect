import { execSync } from 'child_process';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createApp } from './server/app.ts';
import { env, validateProductionEnv } from './server/config/env.ts';
import { prisma } from './server/config/prisma.ts';

function resolveSqliteDbPath(databaseUrl: string): string | null {
  if (!databaseUrl.startsWith('file:')) return null;
  const raw = databaseUrl.slice('file:'.length).split('?')[0];
  if (!raw || raw === ':memory:') return null;
  return path.isAbsolute(raw) ? raw : path.resolve(process.cwd(), 'prisma', raw);
}

function getLocalMigrationNames(): string[] {
  const migrationsDir = path.resolve(process.cwd(), 'prisma', 'migrations');
  if (!fs.existsSync(migrationsDir)) return [];
  return fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

async function ensureLocalDevDatabase() {
  if (env.NODE_ENV !== 'development' || !env.DATABASE_URL.startsWith('file:')) {
    return;
  }

  const sqlitePath = resolveSqliteDbPath(env.DATABASE_URL);
  let needsMigration = !sqlitePath || !fs.existsSync(sqlitePath) || fs.statSync(sqlitePath).size === 0;

  if (!needsMigration) {
    try {
      const tables = await prisma.$queryRaw<{ name: string }[]>`
        SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('User', '_prisma_migrations')
      `;
      const tableNames = new Set(tables.map((t) => t.name));
      if (!tableNames.has('User') || !tableNames.has('_prisma_migrations')) {
        needsMigration = true;
      } else {
        const expectedMigrations = getLocalMigrationNames();
        if (expectedMigrations.length > 0) {
          const applied = await prisma.$queryRaw<{ migration_name: string }[]>`
            SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL
          `;
          const appliedSet = new Set(applied.map((m) => m.migration_name));
          if (expectedMigrations.some((name) => !appliedSet.has(name))) {
            needsMigration = true;
          }
        }
      }
    } catch {
      needsMigration = true;
    }
  }

  if (needsMigration) {
    console.log('Initializing local SQLite database schema and seed data...');
    execSync('npx prisma migrate deploy', { stdio: 'inherit' });
  }

  const userCount = await prisma.user.count();
  if (userCount === 0) {
    console.log('Local SQLite database has no users; seeding sample campus data...');
    execSync('npx tsx prisma/seed.ts', { stdio: 'inherit' });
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
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
          return next();
        }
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
