import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { prisma } from './prisma';

export const SESSION_COOKIE = 'bb_session';
const SESSION_DAYS = 7;

export function hashPassword(pw) {
  return bcrypt.hash(String(pw), 10);
}

export function verifyPassword(pw, hash) {
  return bcrypt.compare(String(pw), String(hash));
}

export async function createSession(userId) {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000);
  await prisma.session.create({ data: { token, userId, expiresAt } });
  return { token, expiresAt };
}

export async function destroySession(token) {
  if (!token) return;
  await prisma.session.deleteMany({ where: { token } }).catch(() => {});
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 3600,
  };
}

async function getSessionUserByToken(token) {
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: true },
  });
  if (!session) return null;
  if (session.expiresAt < new Date()) {
    await destroySession(token);
    return null;
  }
  if (!session.user.isActive) return null;
  return {
    id: session.user.id,
    fullName: session.user.fullName,
    username: session.user.username,
    role: session.user.role,
  };
}

// Untuk Route Handlers (API)
export async function getSessionUserFromRequest(req) {
  const token = req.cookies?.get?.(SESSION_COOKIE)?.value;
  return getSessionUserByToken(token);
}

// Untuk Server Components (halaman)
export async function getSessionUserFromCookies() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return getSessionUserByToken(token);
}

// Guard: wajib login (ADMIN atau USER)
export async function requireAuth(req) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return {
      ok: false,
      res: NextResponse.json(
        { error: 'Sesi tidak valid. Silakan login kembali.' },
        { status: 401 }
      ),
    };
  }
  return { ok: true, user };
}

// Guard: wajib role ADMIN (RBAC di backend)
export async function requireAdmin(req) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth;
  if (auth.user.role !== 'ADMIN') {
    return {
      ok: false,
      res: NextResponse.json(
        { error: 'Akses ditolak. Fitur ini khusus Admin.' },
        { status: 403 }
      ),
    };
  }
  return auth;
}

export function jsonError(message, status = 400, extra = {}) {
  return NextResponse.json({ error: message, ...extra }, { status });
}
