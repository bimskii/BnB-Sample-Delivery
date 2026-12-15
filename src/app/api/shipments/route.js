import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { logActivity, ACT } from '@/lib/activity';
import { allocateTransactionNumber } from '@/lib/txnumber';
import { collapseWs, isValidYMD, ymdToDate, addDaysYMD, normalizeName, isValidPhone, itemTypeLabel } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.res;

  try {
    const sp = new URL(req.url).searchParams;
    const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);
    const pageSize = Math.min(100, Math.max(5, parseInt(sp.get('pageSize') || '10', 10) || 10));

    const AND = [];
    const search = collapseWs(sp.get('search'));
    if (search) {
      AND.push({
        OR: [
          { transactionNumber: { contains: search } },
          { customerNameSnapshot: { contains: search } },
          { recipientName: { contains: search } },
          { user: { is: { fullName: { contains: search } } } },
        ],
      });
    }
    const from = sp.get('dateFrom');
    const to = sp.get('dateTo');
    if (isValidYMD(from)) AND.push({ shipmentDate: { gte: ymdToDate(from) } });
    if (isValidYMD(to)) AND.push({ shipmentDate: { lt: ymdToDate(addDaysYMD(to, 1)) } });
    const userId = parseInt(sp.get('userId') || '', 10);
    if (userId) AND.push({ userId });
    const courier = sp.get('courier');
    if (courier === 'TIKI' || courier === 'FADIL') AND.push({ courier });
    const service = sp.get('courierService');
    if (courier === 'TIKI' && (service === 'REGULER' || service === 'ONS')) {
      AND.push({ courierService: service });
    }
    const itemType = sp.get('itemType');
    if (['ZIPPER', 'BENANG', 'LAINNYA'].includes(itemType)) AND.push({ itemType });

    const where = AND.length ? { AND } : {};
    const [rows, total] = await prisma.$transaction([
      prisma.shipment.findMany({
        where,
        include: {
          user: { select: { fullName: true } },
          customer: { select: { customerName: true } },
          items: true,
        },
        orderBy: [{ shipmentDate: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.shipment.count({ where }),
    ]);

    return NextResponse.json({
      data: rows,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (e) {
    console.error('shipments GET error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}

export async function POST(req) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.res;

  try {
    const body = await req.json().catch(() => null);
    const senderId = auth.user.role === 'ADMIN' ? parseInt(body?.senderId, 10) || auth.user.id : auth.user.id;
    const shipmentDate = String(body?.shipmentDate || '');
    const customerId = parseInt(body?.customerId, 10);
    const address = collapseWs(body?.address);
    const addressUpdateMode = body?.addressUpdateMode === 'master' ? 'master' : 'transaction';
    const phoneNumber = collapseWs(body?.phoneNumber);
    const phoneUpdateMode = body?.phoneUpdateMode === 'master' ? 'master' : 'transaction';
    const courier = body?.courier;
    const courierService = courier === 'TIKI' ? body?.courierService : null;
    const fadilResiNumber = courier === 'FADIL' ? collapseWs(body?.fadilResiNumber) || null : null;
    const recipientName = collapseWs(body?.recipientName);
    const itemType = body?.itemType;
    const itemTypeOther = itemType === 'LAINNYA' ? collapseWs(body?.itemTypeOther) : null;
    const items = Array.isArray(body?.items)
      ? body.items.map((it) => collapseWs(it)).filter(Boolean).slice(0, 50)
      : [];

    // ==== Validasi ====
    const errors = {};
    if (!isValidYMD(shipmentDate)) errors.shipmentDate = 'Tanggal pengiriman tidak valid.';
    if (!customerId) errors.customerId = 'Customer wajib dipilih.';
    if (!address) errors.address = 'Alamat tujuan wajib diisi.';
    if (address.length > 500) errors.address = 'Alamat maksimal 500 karakter.';
    if (phoneNumber && !isValidPhone(phoneNumber)) {
      errors.phoneNumber = 'Nomor telepon tidak valid (3-100 karakter: angka, spasi, +, -, titik, kurung, /, &, koma).';
    }
    if (recipientName.length > 200) errors.recipientName = 'Nama penerima maksimal 200 karakter.';
    if (!recipientName) errors.recipientName = 'Nama penerima wajib diisi.';
    if (courier !== 'TIKI' && courier !== 'FADIL') errors.courier = 'Ekspedisi wajib dipilih.';
    if (courier === 'TIKI' && !['REGULER', 'ONS'].includes(courierService)) {
      errors.courierService = 'Layanan TIKI (Reguler/ONS) wajib dipilih.';
    }
    if (courier === 'FADIL' && !fadilResiNumber) {
      errors.fadilResiNumber = 'No. Resi wajib diisi.';
    }
    if (fadilResiNumber && fadilResiNumber.length > 100) {
      errors.fadilResiNumber = 'Nomor resi maksimal 100 karakter.';
    }
    if (!['ZIPPER', 'BENANG', 'LAINNYA'].includes(itemType)) {
      errors.itemType = 'Jenis barang wajib dipilih.';
    }
    if (itemType === 'LAINNYA' && !itemTypeOther) {
      errors.itemTypeOther = 'Jenis barang wajib diisi.';
    }
    if (itemTypeOther && itemTypeOther.length > 100) {
      errors.itemTypeOther = 'Jenis barang maksimal 100 karakter.';
    }
    if (items.length === 0) errors.items = 'Minimal satu barang sampel harus diisi.';
    if (Object.keys(errors).length) {
      return NextResponse.json({ error: 'Data belum lengkap.', errors }, { status: 400 });
    }

    const sender = await prisma.user.findUnique({ where: { id: senderId } });
    if (!sender || !sender.isActive) {
      return NextResponse.json({ error: 'Pengirim tidak ditemukan / tidak aktif.' }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.findUnique({ where: { id: customerId } });
      if (!customer || customer.isArchived) {
        throw Object.assign(new Error('Customer tidak ditemukan atau sudah diarsipkan.'), { status: 400 });
      }

      // ==== Mekanisme perubahan alamat ====
      const originalAddress = collapseWs(customer.address ?? '');
      const addressChanged = normalizeName(address) !== normalizeName(originalAddress);
      if (addressChanged && addressUpdateMode === 'master') {
        await tx.customer.update({
          where: { id: customer.id },
          data: { address, updatedBy: auth.user.fullName },
        });
        await tx.customerLog.create({
          data: {
            customerId: customer.id,
            action: 'UPDATE_ADDRESS',
            oldAddress: originalAddress || null,
            newAddress: address,
            changedBy: auth.user.fullName,
          },
        });
      }

      // ==== Mekanisme perubahan nomor telepon (mirip alamat) ====
      const originalPhone = collapseWs(customer.phoneNumber ?? '');
      const phoneChanged = phoneNumber !== originalPhone;
      if (phoneChanged && phoneUpdateMode === 'master') {
        await tx.customer.update({
          where: { id: customer.id },
          data: { phoneNumber: phoneNumber || null, updatedBy: auth.user.fullName },
        });
        await tx.customerLog.create({
          data: {
            customerId: customer.id,
            action: 'UPDATE_PHONE',
            oldPhone: originalPhone || null,
            newPhone: phoneNumber || null,
            changedBy: auth.user.fullName,
          },
        });
      }

      const transactionNumber = await allocateTransactionNumber(tx, shipmentDate);

      const shipment = await tx.shipment.create({
        data: {
          transactionNumber,
          userId: senderId,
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
          items: { create: items.map((itemName) => ({ itemName })) },
        },
        include: { items: true },
      });

      return { shipment, customer, addressChanged, addressUpdateMode, originalAddress, phoneChanged, phoneUpdateMode, originalPhone };
    });

    const { shipment, customer, addressChanged: addrChanged, addressUpdateMode: finalMode, originalAddress, phoneChanged: phChanged, phoneUpdateMode: finalPhoneMode, originalPhone } = result;

    // ==== Activity Log ====
    await logActivity(
      auth.user.id,
      ACT.SHIPMENT_CREATE,
      `Pengiriman ${shipment.transactionNumber} dibuat untuk ${shipment.customerNameSnapshot}`,
      null,
      JSON.stringify({
        nomor: shipment.transactionNumber,
        tanggal: shipmentDate,
        pengirim: sender.fullName,
        customer: customer.customerName,
        alamat: address,
        telepon: phoneNumber || '(kosong)',
        ekspedisi: courier + (courierService ? ` ${courierService}` : ''),
        resi: fadilResiNumber,
        jenisBarang: itemTypeLabel(itemType, itemTypeOther),
        penerima: recipientName,
        items,
      })
    );
    if (addrChanged && finalMode === 'master') {
      await logActivity(
        auth.user.id,
        ACT.CUSTOMER_ADDRESS_MASTER,
        `Alamat MASTER customer "${customer.customerName}" diperbarui (via pengiriman ${shipment.transactionNumber})`,
        originalAddress || '(kosong)',
        address
      );
    } else if (addrChanged) {
      await logActivity(
        auth.user.id,
        ACT.CUSTOMER_ADDRESS_TX,
        `Alamat khusus transaksi ${shipment.transactionNumber} berbeda dari alamat master "${customer.customerName}" (master tidak berubah)`,
        originalAddress || '(kosong)',
        address
      );
    }
    if (phChanged && finalPhoneMode === 'master') {
      await logActivity(
        auth.user.id,
        ACT.CUSTOMER_PHONE_MASTER,
        `No. telepon MASTER customer "${customer.customerName}" diperbarui (via pengiriman ${shipment.transactionNumber})`,
        originalPhone || '(kosong)',
        phoneNumber || '(kosong)'
      );
    } else if (phChanged) {
      await logActivity(
        auth.user.id,
        ACT.CUSTOMER_PHONE_TX,
        `No. telepon khusus transaksi ${shipment.transactionNumber} berbeda dari telepon master "${customer.customerName}" (master tidak berubah)`,
        originalPhone || '(kosong)',
        phoneNumber || '(kosong)'
      );
    }

    return NextResponse.json({ shipment }, { status: 201 });
  } catch (e) {
    if (e.status) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error('shipments POST error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
