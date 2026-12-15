import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireAdmin } from '@/lib/auth';
import { logActivity, ACT } from '@/lib/activity';
import { collapseWs, normalizeName, isValidPhone } from '@/lib/utils';

export const dynamic = 'force-dynamic';

function parseId(id) {
  return parseInt(id, 10);
}

export async function GET(req, { params }) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.res;
  try {
    const { id } = await params;
    const customer = await prisma.customer.findUnique({
      where: { id: parseId(id) },
      include: { _count: { select: { shipments: true } } },
    });
    if (!customer) return NextResponse.json({ error: 'Customer tidak ditemukan.' }, { status: 404 });
    return NextResponse.json({ customer });
  } catch (e) {
    console.error('customer GET error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}

export async function PUT(req, { params }) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.res;
  try {
    const { id } = await params;
    const customerId = parseId(id);
    const body = await req.json().catch(() => null);

    // Restore dari arsip (khusus Admin)
    if (body?.action === 'restore') {
      if (auth.user.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Akses ditolak. Fitur ini khusus Admin.' }, { status: 403 });
      }
      const cust = await prisma.customer.update({
        where: { id: customerId },
        data: { isArchived: false, deletedAt: null, updatedBy: auth.user.fullName },
      });
      await logActivity(auth.user.id, ACT.CUSTOMER_RESTORE, `Customer "${cust.customerName}" dipulihkan dari arsip`, null, cust.customerName);
      return NextResponse.json({ customer: cust });
    }

    const name = collapseWs(body?.customerName);
    const address = collapseWs(body?.address);
    const phoneNumber = collapseWs(body?.phoneNumber);
    if (address.length > 500) {
      return NextResponse.json({ error: 'Alamat maksimal 500 karakter.' }, { status: 400 });
    }
    if (phoneNumber && !isValidPhone(phoneNumber)) {
      return NextResponse.json({ error: 'Nomor telepon tidak valid (3-100 karakter: angka, spasi, +, -, titik, kurung, /, &, koma).' }, { status: 400 });
    }

    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) return NextResponse.json({ error: 'Customer tidak ditemukan.' }, { status: 404 });

    const isAdmin = auth.user.role === 'ADMIN';
    const nameChanged = name && normalizeName(name) !== normalizeName(customer.customerName);

    // RBAC: USER tidak boleh mengubah nama customer
    if (!isAdmin && nameChanged) {
      return NextResponse.json(
        { error: 'Nama customer hanya dapat diubah oleh Admin.' },
        { status: 403 }
      );
    }

    if (nameChanged) {
      if (!name) return NextResponse.json({ error: 'Nama customer wajib diisi.' }, { status: 400 });
      if (name.length > 200) return NextResponse.json({ error: 'Nama customer maksimal 200 karakter.' }, { status: 400 });
      const dup = await prisma.customer.findUnique({ where: { normalizedName: normalizeName(name) } });
      if (dup && dup.id !== customerId) {
        return NextResponse.json(
          { error: `Nama sudah digunakan oleh customer lain: "${dup.customerName}".`, existing: { id: dup.id, customerName: dup.customerName, address: dup.address } },
          { status: 409 }
        );
      }
    }

    const addressChanged = address !== collapseWs(customer.address ?? '');
    const phoneChanged = phoneNumber !== collapseWs(customer.phoneNumber ?? '');
    if (!nameChanged && !addressChanged && !phoneChanged) {
      return NextResponse.json({ customer, unchanged: true });
    }

    const updated = await prisma.customer.update({
      where: { id: customerId },
      data: {
        ...(nameChanged ? { customerName: name, normalizedName: normalizeName(name) } : {}),
        ...(addressChanged ? { address: address || null } : {}),
        ...(phoneChanged ? { phoneNumber: phoneNumber || null } : {}),
        updatedBy: auth.user.fullName,
      },
    });

    // Label aksi mencakup semua kombinasi perubahan
    const changes = [nameChanged && 'NAME', addressChanged && 'ADDRESS', phoneChanged && 'PHONE'].filter(Boolean);
    const actionMap = {
      NAME: 'UPDATE_NAME',
      ADDRESS: 'UPDATE_ADDRESS',
      PHONE: 'UPDATE_PHONE',
      'NAME,ADDRESS': 'UPDATE_NAME_ADDRESS',
      'NAME,PHONE': 'UPDATE_NAME_PHONE',
      'ADDRESS,PHONE': 'UPDATE_ADDRESS_PHONE',
      'NAME,ADDRESS,PHONE': 'UPDATE_NAME_ADDRESS_PHONE',
    };
    await prisma.customerLog.create({
      data: {
        customerId,
        action: actionMap[changes.join(',')] || 'UPDATE_ADDRESS',
        oldName: nameChanged ? customer.customerName : null,
        newName: nameChanged ? name : null,
        oldAddress: addressChanged ? customer.address || '(kosong)' : null,
        newAddress: addressChanged ? address || '(kosong)' : null,
        oldPhone: phoneChanged ? customer.phoneNumber || '(kosong)' : null,
        newPhone: phoneChanged ? phoneNumber || '(kosong)' : null,
        changedBy: auth.user.fullName,
      },
    });

    if (nameChanged) {
      await logActivity(auth.user.id, ACT.CUSTOMER_UPDATE, `Nama customer diubah: "${customer.customerName}" -> "${name}"`, customer.customerName, name);
    }
    if (addressChanged) {
      // Perubahan alamat MASTER dari menu Master Customer
      await logActivity(
        auth.user.id,
        ACT.CUSTOMER_ADDRESS_MASTER,
        `Alamat MASTER customer "${updated.customerName}" diperbarui (via menu Master Customer)`,
        customer.address || '(kosong)',
        address || '(kosong)'
      );
    }
    if (phoneChanged) {
      // Perubahan nomor telepon MASTER dari menu Master Customer
      await logActivity(
        auth.user.id,
        ACT.CUSTOMER_PHONE_MASTER,
        `No. telepon MASTER customer "${updated.customerName}" diperbarui (via menu Master Customer)`,
        customer.phoneNumber || '(kosong)',
        phoneNumber || '(kosong)'
      );
    }

    return NextResponse.json({ customer: updated });
  } catch (e) {
    console.error('customer PUT error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  const auth = await requireAdmin(req); // Hanya Admin boleh menghapus
  if (!auth.ok) return auth.res;
  try {
    const { id } = await params;
    const customerId = parseId(id);
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      include: { _count: { select: { shipments: true } } },
    });
    if (!customer) return NextResponse.json({ error: 'Customer tidak ditemukan.' }, { status: 404 });

    if (customer.isArchived) {
      if (customer._count.shipments > 0) {
        return NextResponse.json(
          { error: 'Customer memiliki riwayat pengiriman dan hanya dapat diarsipkan (bukan dihapus permanen).' },
          { status: 409 }
        );
      }
      // Tidak punya riwayat & sudah diarsipkan -> hapus permanen
      await prisma.customer.delete({ where: { id: customerId } });
      await logActivity(auth.user.id, ACT.CUSTOMER_ARCHIVE, `Customer "${customer.customerName}" dihapus permanen (tanpa riwayat pengiriman)`, customer.customerName, null);
      return NextResponse.json({ ok: true, permanent: true });
    }

    // Soft delete / arsip: data tetap tersimpan karena dipakai riwayat pengiriman
    await prisma.customer.update({
      where: { id: customerId },
      data: { isArchived: true, deletedAt: new Date(), updatedBy: auth.user.fullName },
    });
    await prisma.customerLog.create({
      data: { customerId, action: 'ARCHIVE', changedBy: auth.user.fullName },
    });
    await logActivity(
      auth.user.id,
      ACT.CUSTOMER_ARCHIVE,
      `Customer "${customer.customerName}" diarsipkan (soft delete). Riwayat pengiriman tetap tersimpan.`,
      customer.customerName,
      null
    );
    return NextResponse.json({ ok: true, archived: true });
  } catch (e) {
    console.error('customer DELETE error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
