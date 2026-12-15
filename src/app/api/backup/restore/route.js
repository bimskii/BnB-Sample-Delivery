import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logActivity, ACT } from '@/lib/activity';
import { DB_PATH, BACKUP_DIR, ensureBackupDir } from '@/lib/backup-paths';
import { applyPendingMigrations } from '@/lib/db-migrate';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const SQLITE_MAGIC = Buffer.from('SQLite format 3\0');

// Restore database dari file .db yang diunggah (khusus Admin).
// Seluruh data kembali ke kondisi file backup.
export async function POST(req) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.res;
  try {
    const fd = await req.formData();
    const file = fd.get('file');
    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'File database (.db) wajib dipilih.' }, { status: 400 });
    }
    if (!file.name.toLowerCase().endsWith('.db')) {
      return NextResponse.json({ error: 'Format file harus .db (hasil backup SQLite).' }, { status: 400 });
    }
    const buf = Buffer.from(await file.arrayBuffer());
    if (buf.length < 100 || !buf.subarray(0, 16).equals(SQLITE_MAGIC)) {
      return NextResponse.json({ error: 'File bukan database SQLite yang valid.' }, { status: 400 });
    }

    ensureBackupDir();
    const tmpPath = path.join(BACKUP_DIR, `restore-upload-${Date.now()}.tmp`);
    fs.writeFileSync(tmpPath, buf);

    // Tutup koneksi, timpa file database.
    await prisma.$disconnect();
    try {
      fs.copyFileSync(tmpPath, DB_PATH);
    } finally {
      fs.rmSync(tmpPath, { force: true });
    }

    // ==== Restore otomatis: sesuaikan struktur database lama dengan aplikasi sekarang ====
    // File backup lama belum memiliki kolom baru (mis. nomor telepon) — migrasi yang
    // belum dijalankan diterapkan otomatis. Data tidak diubah, hanya strukturnya.
    let schemaNote = '';
    try {
      const applied = await applyPendingMigrations();
      if (applied.length > 0) {
        schemaNote = ` Struktur database disesuaikan otomatis (${applied.length} pembaruan: ${applied.join(', ')}).`;
      }
    } catch (migErr) {
      console.error('auto-migrate after restore error:', migErr);
      schemaNote = ' Namun penyesuaian struktur database GAGAL — jalankan "npx prisma migrate deploy" secara manual.';
    }
    await prisma.$connect().catch(() => {});

    await logActivity(
      auth.user.id,
      ACT.BACKUP_RESTORE,
      `Database direstore dari file "${file.name}" (${buf.length} bytes)${schemaNote}`,
      null,
      file.name
    );
    return NextResponse.json({ ok: true, message: `Restore berhasil. Database telah dikembalikan ke kondisi file backup.${schemaNote}` });
  } catch (e) {
    console.error('backup restore error:', e);
    await prisma.$connect().catch(() => {});
    return NextResponse.json({ error: 'Gagal restore: ' + e.message }, { status: 500 });
  }
}
