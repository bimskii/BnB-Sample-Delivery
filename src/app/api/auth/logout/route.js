import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SESSION_COOKIE, getSessionUserFromRequest, destroySession } from '@/lib/auth';
import { logActivity, ACT } from '@/lib/activity';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const user = await getSessionUserFromRequest(req);
    const token = req.cookies?.get?.(SESSION_COOKIE)?.value;
    if (token) await destroySession(token);
    if (user) await logActivity(user.id, ACT.LOGOUT, 'Logout');
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
    return res;
  } catch (e) {
    console.error('logout error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
