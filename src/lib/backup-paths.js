import path from 'path';
import fs from 'fs';

export const PRISMA_DIR = path.join(process.cwd(), 'prisma');
export const BACKUP_DIR = path.join(PRISMA_DIR, 'backups');

export function resolveDbPath() {
  const url = process.env.DATABASE_URL || 'file:./dev.db';
  const file = url.replace(/^file:/, '').replace(/^\//, '');
  return path.resolve(PRISMA_DIR, file);
}

export const DB_PATH = resolveDbPath();

export function ensureBackupDir() {
  if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });
}
