import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// Opsi pengirim untuk semua user yang login (id + nama saja)
export async function GET(req) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.res;
  try {
    const users = await prisma.user.findMany({
      where: { isActive: true },
      orderBy: { fullName: 'asc' },
      select: { id: true, fullName: true },
    });
    return NextResponse.json({ data: users });
  } catch (e) {
    console.error('users options error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
