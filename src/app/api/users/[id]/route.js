import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireAdmin, hashPassword } from '@/lib/auth';
import { logActivity, ACT } from '@/lib/activity';
import { collapseWs } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function PUT(req, { params }) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.res;
  try {
    const { id } = await params;
    const userId = parseInt(id, 10);
    const body = await req.json().catch(() => null);

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) return NextResponse.json({ error: 'User tidak ditemukan.' }, { status: 404 });

    // Restu diri sendiri: tidak boleh menonaktifkan/menurunkan role sendiri
    const selfDemote =
      userId === auth.user.id &&
      ((body.isActive === false && target.isActive) || (body.role === 'USER' && target.role === 'ADMIN'));
    if (selfDemote) {
      return NextResponse.json({ error: 'Anda tidak dapat menonaktifkan atau menurunkan role akun sendiri.' }, { status: 400 });
    }

    // Pastikan selalu ada minimal satu ADMIN aktif
    const willLoseActiveAdmin =
      target.role === 'ADMIN' &&
      target.isActive &&
      ((body.role === 'USER' && target.role === 'ADMIN') || body.isActive === false);
    if (willLoseActiveAdmin) {
      const activeAdmins = await prisma.user.count({ where: { role: 'ADMIN', isActive: true, NOT: { id: userId } } });
      if (activeAdmins === 0) {
        return NextResponse.json({ error: 'Minimal harus ada satu Admin aktif.' }, { status: 400 });
      }
    }

    const data = {};
    if (body.fullName !== undefined) {
      const fullName = collapseWs(body.fullName);
      if (!fullName) return NextResponse.json({ error: 'Nama lengkap wajib diisi.' }, { status: 400 });
      data.fullName = fullName;
    }
    let usernameChanged = null;
    if (body.username !== undefined) {
      const username = collapseWs(body.username).toLowerCase();
      if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
        return NextResponse.json({ error: 'Username 3-30 karakter, hanya huruf kecil, angka, titik, garis bawah, strip.' }, { status: 400 });
      }
      const dup = await prisma.user.findUnique({ where: { username } });
      if (dup && dup.id !== userId) {
        return NextResponse.json({ error: `Username "${username}" sudah digunakan.` }, { status: 409 });
      }
      if (username !== target.username) {
        data.username = username;
        usernameChanged = { old: target.username, new: username };
      }
    }
    if (body.role !== undefined) data.role = body.role === 'ADMIN' ? 'ADMIN' : 'USER';
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);

    let passwordReset = false;
    if (body.password !== undefined && body.password !== '') {
      const password = String(body.password);
      if (password.length < 6) {
        return NextResponse.json({ error: 'Password minimal 6 karakter.' }, { status: 400 });
      }
      data.passwordHash = await hashPassword(password);
      passwordReset = true;
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, fullName: true, username: true, role: true, isActive: true },
    });

    await logActivity(
      auth.user.id,
      ACT.USER_UPDATE,
      `User "${user.username}" (${user.fullName}) diperbarui${passwordReset ? ' + reset password' : ''}`,
      JSON.stringify({ fullName: target.fullName, username: target.username, role: target.role, isActive: target.isActive }),
      JSON.stringify({ fullName: user.fullName, username: user.username, role: user.role, isActive: user.isActive })
    );
    if (passwordReset) {
      await logActivity(auth.user.id, ACT.USER_PASSWORD_RESET, `Password user "${user.username}" direset oleh Admin`, null, null);
    }
    if (usernameChanged) {
      await logActivity(auth.user.id, ACT.USER_UPDATE, `Username diubah: "${usernameChanged.old}" -> "${usernameChanged.new}"`, usernameChanged.old, usernameChanged.new);
    }

    return NextResponse.json({ user });
  } catch (e) {
    console.error('user PUT error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.res;
  try {
    const { id } = await params;
    const userId = parseInt(id, 10);
    if (userId === auth.user.id) {
      return NextResponse.json({ error: 'Anda tidak dapat menghapus akun sendiri.' }, { status: 400 });
    }
    const target = await prisma.user.findUnique({
      where: { id: userId },
      include: { _count: { select: { shipments: true } } },
    });
    if (!target) return NextResponse.json({ error: 'User tidak ditemukan.' }, { status: 404 });

    if (target._count.shipments > 0) {
      return NextResponse.json(
        { error: `User memiliki ${target._count.shipments} pengiriman. Nonaktifkan akun tersebut saja agar riwayat tetap benar.` },
        { status: 409 }
      );
    }
    await prisma.user.delete({ where: { id: userId } });
    await logActivity(auth.user.id, ACT.USER_DELETE, `User "${target.username}" (${target.fullName}) dihapus`, JSON.stringify({ username: target.username, fullName: target.fullName, role: target.role }), null);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('user DELETE error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
