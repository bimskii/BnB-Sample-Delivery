import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { BACKUP_DIR } from '@/lib/backup-paths';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

// Download file backup (khusus Admin)
export async function GET(req) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.res;
  try {
    const name = new URL(req.url).searchParams.get('name') || '';
    if (!/^[A-Za-z0-9._-]+\.db$/.test(name)) {
      return NextResponse.json({ error: 'Nama file tidak valid.' }, { status: 400 });
    }
    const filePath = path.join(BACKUP_DIR, name);
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: 'File backup tidak ditemukan.' }, { status: 404 });
    }
    const buf = fs.readFileSync(filePath);
    return new Response(buf, {
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${name}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    console.error('backup download error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
