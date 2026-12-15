import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, hashPassword } from '@/lib/auth';
import { logActivity, ACT } from '@/lib/activity';
import { collapseWs } from '@/lib/utils';

export const dynamic = 'force-dynamic';

// Daftar user (khusus Admin)
export async function GET(req) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.res;
  try {
    const users = await prisma.user.findMany({
      orderBy: { username: 'asc' },
      select: { id: true, fullName: true, username: true, role: true, isActive: true, createdAt: true, _count: { select: { shipments: true } } },
    });
    return NextResponse.json({ data: users });
  } catch (e) {
    console.error('users GET error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}

// Tambah user (khusus Admin) - User tidak boleh membuat akun sendiri
export async function POST(req) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.res;
  try {
    const body = await req.json().catch(() => null);
    const fullName = collapseWs(body?.fullName);
    const username = collapseWs(body?.username).toLowerCase();
    const password = String(body?.password ?? '');
    const role = body?.role === 'ADMIN' ? 'ADMIN' : 'USER';
    const isActive = body?.isActive === undefined ? true : Boolean(body.isActive);

    if (!fullName) return NextResponse.json({ error: 'Nama lengkap wajib diisi.' }, { status: 400 });
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
      return NextResponse.json({ error: 'Username 3-30 karakter, hanya huruf kecil, angka, titik, garis bawah, strip.' }, { status: 400 });
    }
    if (password.length < 6) return NextResponse.json({ error: 'Password minimal 6 karakter.' }, { status: 400 });

    const dup = await prisma.user.findUnique({ where: { username } });
    if (dup) return NextResponse.json({ error: `Username "${username}" sudah digunakan.` }, { status: 409 });

    const user = await prisma.user.create({
      data: { fullName, username, passwordHash: await hashPassword(password), role, isActive },
      select: { id: true, fullName: true, username: true, role: true, isActive: true, createdAt: true },
    });
    await logActivity(auth.user.id, ACT.USER_CREATE, `User "${username}" (${fullName}) dibuat dengan role ${role}`, null, JSON.stringify({ username, fullName, role, isActive }));
    return NextResponse.json({ user }, { status: 201 });
  } catch (e) {
    console.error('users POST error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
