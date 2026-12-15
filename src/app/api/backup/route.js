import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { logActivity, ACT } from '@/lib/activity';
import { DB_PATH, BACKUP_DIR, ensureBackupDir } from '@/lib/backup-paths';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

// Daftar file backup (khusus Admin)
export async function GET(req) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.res;
  try {
    ensureBackupDir();
    const files = fs
      .readdirSync(BACKUP_DIR)
      .filter((f) => f.endsWith('.db') && !f.endsWith('.tmp'))
      .map((name) => {
        const st = fs.statSync(path.join(BACKUP_DIR, name));
        return { name, size: st.size, createdAt: st.mtime.toISOString() };
      })
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    return NextResponse.json({ data: files, dbPath: 'prisma/dev.db' });
  } catch (e) {
    console.error('backup GET error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}

// Buat backup database (khusus Admin)
export async function POST(req) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.res;
  try {
    ensureBackupDir();
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
    const dest = path.join(BACKUP_DIR, `backup-${stamp}.db`);
    fs.copyFileSync(DB_PATH, dest);
    const size = fs.statSync(dest).size;
    await logActivity(auth.user.id, ACT.BACKUP_CREATE, `Backup database dibuat: backup-${stamp}.db`, null, dest);
    return NextResponse.json({ ok: true, name: `backup-${stamp}.db`, size });
  } catch (e) {
    console.error('backup POST error:', e);
    return NextResponse.json({ error: 'Gagal membuat backup: ' + e.message }, { status: 500 });
  }
}
