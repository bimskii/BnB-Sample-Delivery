import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireAdmin } from '@/lib/auth';
import { logActivity, ACT } from '@/lib/activity';
import { collapseWs, isValidYMD, ymdToDate, isValidPhone, itemTypeLabel } from '@/lib/utils';

export const dynamic = 'force-dynamic';

function parseId(params) {
  return parseInt(params?.id, 10);
}

export async function GET(req, { params }) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.res;
  try {
    const { id } = await params;
    const shipment = await prisma.shipment.findUnique({
      where: { id: parseId({ id }) },
      include: {
        items: true,
        user: { select: { id: true, fullName: true, username: true } },
        customer: { select: { id: true, customerName: true, address: true, phoneNumber: true } },
      },
    });
    if (!shipment) return NextResponse.json({ error: 'Pengiriman tidak ditemukan.' }, { status: 404 });
    return NextResponse.json({ shipment });
  } catch (e) {
    console.error('shipment GET error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}

export async function PUT(req, { params }) {
  const auth = await requireAdmin(req); // Hanya Admin boleh mengedit
  if (!auth.ok) return auth.res;
  try {
    const { id } = await params;
    const shipmentId = parseId({ id });
    const body = await req.json().catch(() => null);

    const shipmentDate = String(body?.shipmentDate || '');
    const customerId = parseInt(body?.customerId, 10);
    const senderId = parseInt(body?.senderId, 10);
    const address = collapseWs(body?.address);
    const phoneNumber = collapseWs(body?.phoneNumber);
    const courier = body?.courier;
    const courierService = courier === 'TIKI' ? body?.courierService : null;
    const fadilResiNumber = courier === 'FADIL' ? collapseWs(body?.fadilResiNumber) || null : null;
    const recipientName = collapseWs(body?.recipientName);
    const itemType = body?.itemType;
    const itemTypeOther = itemType === 'LAINNYA' ? collapseWs(body?.itemTypeOther) : null;
    const items = Array.isArray(body?.items)
      ? body.items.map((it) => collapseWs(it)).filter(Boolean).slice(0, 50)
      : [];

    const errors = {};
    if (!isValidYMD(shipmentDate)) errors.shipmentDate = 'Tanggal pengiriman tidak valid.';
    if (!customerId) errors.customerId = 'Customer wajib dipilih.';
    if (!address) errors.address = 'Alamat tujuan wajib diisi.';
    if (phoneNumber && !isValidPhone(phoneNumber)) {
      errors.phoneNumber = 'Nomor telepon tidak valid (3-100 karakter: angka, spasi, +, -, titik, kurung, /, &, koma).';
    }
    if (!recipientName) errors.recipientName = 'Nama penerima wajib diisi.';
    if (courier !== 'TIKI' && courier !== 'FADIL') errors.courier = 'Ekspedisi wajib dipilih.';
    if (courier === 'TIKI' && !['REGULER', 'ONS'].includes(courierService)) {
      errors.courierService = 'Layanan TIKI (Reguler/ONS) wajib dipilih.';
    }
    if (courier === 'FADIL' && !fadilResiNumber) errors.fadilResiNumber = 'No. Resi wajib diisi.';
    if (!['ZIPPER', 'BENANG', 'LAINNYA'].includes(itemType)) {
      errors.itemType = 'Jenis barang wajib dipilih.';
    }
    if (itemType === 'LAINNYA' && !itemTypeOther) {
      errors.itemTypeOther = 'Jenis barang wajib diisi.';
    }
    if (itemTypeOther && itemTypeOther.length > 100) {
      errors.itemTypeOther = 'Jenis barang maksimal 100 karakter.';
    }
    if (!items.length) errors.items = 'Minimal satu barang sampel harus diisi.';
    if (Object.keys(errors).length) {
      return NextResponse.json({ error: 'Data belum lengkap.', errors }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const old = await tx.shipment.findUnique({ where: { id: shipmentId }, include: { items: true } });
      if (!old) throw Object.assign(new Error('Pengiriman tidak ditemukan.'), { status: 404 });

      const customer = await tx.customer.findUnique({ where: { id: customerId } });
      if (!customer || customer.isArchived) {
        throw Object.assign(new Error('Customer tidak ditemukan atau sudah diarsipkan.'), { status: 400 });
      }
      const sender = await tx.user.findUnique({ where: { id: senderId || old.userId } });
      if (!sender || !sender.isActive) {
        throw Object.assign(new Error('Pengirim tidak ditemukan / tidak aktif.'), { status: 400 });
      }

      const shipment = await tx.shipment.update({
        where: { id: shipmentId },
        data: {
          userId: sender.id,
          customerId: customer.id,
          shipmentDate: ymdToDate(shipmentDate),
          customerNameSnapshot: customer.customerName,
          addressSnapshot: address,
          phoneSnapshot: phoneNumber || null,
          courier,
          courierService,
          fadilResiNumber,
          itemType,
          itemTypeOther,
          recipientName,
        },
        include: { items: true },
      });
      await tx.shipmentItem.deleteMany({ where: { shipmentId } });
      await tx.shipmentItem.createMany({
        data: items.map((itemName) => ({ shipmentId, itemName })),
      });

      const fresh = await tx.shipment.findUnique({
        where: { id: shipmentId },
        include: { items: true },
      });
      return { shipment: fresh, old, customer, sender };
    });

    const { shipment, old, customer, sender } = updated;
    const brief = (s) => ({
      nomor: s.transactionNumber,
      tanggal: String(s.shipmentDate).slice(0, 10),
      pengirim: s.userId,
      customer: s.customerNameSnapshot,
      alamat: s.addressSnapshot,
      telepon: s.phoneSnapshot || '(kosong)',
      ekspedisi: s.courier + (s.courierService ? ` ${s.courierService}` : ''),
      resi: s.fadilResiNumber,
      jenisBarang: itemTypeLabel(s.itemType, s.itemTypeOther),
      penerima: s.recipientName,
      items: s.items.map((i) => i.itemName),
    });
    await logActivity(
      auth.user.id,
      ACT.SHIPMENT_UPDATE,
      `Pengiriman ${shipment.transactionNumber} diubah`,
      JSON.stringify(brief(old)),
      JSON.stringify({ ...brief(shipment), customer: customer.customerName, pengirim: sender.fullName })
    );

    return NextResponse.json({ shipment });
  } catch (e) {
    if (e.status) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error('shipment PUT error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  const auth = await requireAdmin(req); // Hanya Admin boleh menghapus
  if (!auth.ok) return auth.res;
  try {
    const { id } = await params;
    const shipmentId = parseId({ id });
    const old = await prisma.shipment.findUnique({
      where: { id: shipmentId },
      include: { items: true, user: { select: { fullName: true } } },
    });
    if (!old) return NextResponse.json({ error: 'Pengiriman tidak ditemukan.' }, { status: 404 });

    await prisma.shipment.delete({ where: { id: shipmentId } });
    await logActivity(
      auth.user.id,
      ACT.SHIPMENT_DELETE,
      `Pengiriman ${old.transactionNumber} dihapus`,
      JSON.stringify({
        nomor: old.transactionNumber,
        tanggal: String(old.shipmentDate).slice(0, 10),
        pengirim: old.user.fullName,
        customer: old.customerNameSnapshot,
        alamat: old.addressSnapshot,
        ekspedisi: old.courier + (old.courierService ? ` ${old.courierService}` : ''),
        resi: old.fadilResiNumber,
        jenisBarang: itemTypeLabel(old.itemType, old.itemTypeOther),
        penerima: old.recipientName,
        items: old.items.map((i) => i.itemName),
      }),
      null
    );
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('shipment DELETE error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
