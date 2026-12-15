import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword, createSession, sessionCookieOptions, SESSION_COOKIE } from '@/lib/auth';
import { logActivity, ACT } from '@/lib/activity';
import { collapseWs } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => null);
    const username = collapseWs(body?.username);
    const password = String(body?.password ?? '');
    if (!username || !password) {
      return NextResponse.json({ error: 'Username dan password wajib diisi.' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { username } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      await logActivity(user?.id ?? null, ACT.LOGIN_FAILED, `Percobaan login gagal untuk username "${username}"`);
      return NextResponse.json({ error: 'Username atau password salah.' }, { status: 401 });
    }
    if (!user.isActive) {
      return NextResponse.json({ error: 'Akun Anda nonaktif. Silakan hubungi Admin.' }, { status: 403 });
    }

    const { token } = await createSession(user.id);
    await logActivity(user.id, ACT.LOGIN, `Login berhasil (${user.role})`);

    const res = NextResponse.json({
      user: { id: user.id, fullName: user.fullName, username: user.username, role: user.role },
    });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return res;
  } catch (e) {
    console.error('login error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
