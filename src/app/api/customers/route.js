import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireAdmin } from '@/lib/auth';
import { logActivity, ACT } from '@/lib/activity';
import { collapseWs, normalizeName, isValidPhone } from '@/lib/utils';

export const dynamic = 'force-dynamic';

// GET: daftar customer.
// mode=lookup -> untuk dropdown autocomplete (ringan, maks 20)
// mode=full   -> untuk tabel master customer (paginasi + jumlah pengiriman)
export async function GET(req) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.res;

  try {
    const sp = new URL(req.url).searchParams;
    const search = collapseWs(sp.get('search'));
    const mode = sp.get('mode') || 'full';
    const nameFilter = search
      ? {
          OR: [
            { customerName: { contains: search } },
            { normalizedName: { contains: search.toLowerCase() } },
          ],
        }
      : {};

    if (mode === 'lookup') {
      const data = await prisma.customer.findMany({
        where: { isArchived: false, ...nameFilter },
        select: { id: true, customerName: true, address: true, phoneNumber: true },
        orderBy: { customerName: 'asc' },
        take: 20,
      });
      return NextResponse.json({ data });
    }

    const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);
    const pageSize = Math.min(100, Math.max(5, parseInt(sp.get('pageSize') || '10', 10) || 10));
    const isArchived = sp.get('archived') === '1';
    const isAdmin = auth.user.role === 'ADMIN';
    const where = {
      isArchived,
      ...nameFilter,
      ...(isArchived && !isAdmin ? {} : {}),
    };
    if (isArchived && !isAdmin) return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });

    const [rows, total] = await prisma.$transaction([
      prisma.customer.findMany({
        where,
        include: { _count: { select: { shipments: true } } },
        orderBy: { customerName: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.customer.count({ where }),
    ]);

    return NextResponse.json({
      data: rows,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (e) {
    console.error('customers GET error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}

// POST: tambah customer baru (Admin & User)
export async function POST(req) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.res;

  try {
    const body = await req.json().catch(() => null);
    const name = collapseWs(body?.customerName);
    const address = collapseWs(body?.address);
    const phoneNumber = collapseWs(body?.phoneNumber);

    if (!name) return NextResponse.json({ error: 'Nama customer wajib diisi.' }, { status: 400 });
    if (name.length > 200) return NextResponse.json({ error: 'Nama customer maksimal 200 karakter.' }, { status: 400 });
    if (address.length > 500) return NextResponse.json({ error: 'Alamat maksimal 500 karakter.' }, { status: 400 });
    if (phoneNumber && !isValidPhone(phoneNumber)) {
      return NextResponse.json({ error: 'Nomor telepon tidak valid (3-100 karakter: angka, spasi, +, -, titik, kurung, /, &, koma).' }, { status: 400 });
    }

    const normalized = normalizeName(name);
    const existing = await prisma.customer.findUnique({ where: { normalizedName: normalized } });
    if (existing && !existing.isArchived) {
      // Deteksi duplikat (tanpa membedakan huruf besar/kecil & spasi berlebih)
      return NextResponse.json(
        {
          error: `Customer sudah terdaftar: "${existing.customerName}".`,
          existing: { id: existing.id, customerName: existing.customerName, address: existing.address, phoneNumber: existing.phoneNumber },
        },
        { status: 409 }
      );
    }
    if (existing && existing.isArchived) {
      // customer lama yang diarsipkan -> aktifkan kembali dengan data baru
      const restored = await prisma.customer.update({
        where: { id: existing.id },
        data: {
          customerName: name,
          normalizedName: normalized,
          address: address || existing.address,
          phoneNumber: phoneNumber || existing.phoneNumber,
          isArchived: false,
          deletedAt: null,
          updatedBy: auth.user.fullName,
        },
      });
      await logActivity(auth.user.id, ACT.CUSTOMER_CREATE, `Customer "${name}" ditambahkan (memulihkan data arsip)`, null, name);
      return NextResponse.json({ customer: restored }, { status: 201 });
    }

    const customer = await prisma.customer.create({
      data: {
        customerName: name,
        normalizedName: normalized,
        address: address || null,
        phoneNumber: phoneNumber || null,
        createdBy: auth.user.fullName,
        updatedBy: auth.user.fullName,
      },
    });
    await prisma.customerLog.create({
      data: { customerId: customer.id, action: 'CREATE', newName: name, newAddress: address || null, newPhone: phoneNumber || null, changedBy: auth.user.fullName },
    });
    await logActivity(auth.user.id, ACT.CUSTOMER_CREATE, `Customer "${name}" ditambahkan`, null, JSON.stringify({ nama: name, alamat: address || '(kosong)' }));

    return NextResponse.json({ customer }, { status: 201 });
  } catch (e) {
    console.error('customers POST error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
