import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { logActivity, ACT } from '@/lib/activity';
import { collapseWs, normalizeName, isValidPhone } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const MAX_ROWS = 10000;

// Import database customer dari file Excel (.xlsx / .xls) - khusus Admin.
// mode=preview : baca file, validasi, deteksi duplikat, TANPA menyimpan
// mode=commit  : simpan dalam satu transaksi database (updateExisting opsional)
export async function POST(req) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.res;

  try {
    const fd = await req.formData();
    const file = fd.get('file');
    const mode = fd.get('mode') === 'commit' ? 'commit' : 'preview';
    const updateExisting = fd.get('updateExisting') === '1';

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'File Excel wajib dipilih.' }, { status: 400 });
    }
    const fileName = String(file.name || '').toLowerCase();
    if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls')) {
      return NextResponse.json({ error: 'Format file harus .xlsx atau .xls' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let rows;
    try {
      const wb = XLSX.read(buffer, { type: 'buffer' });
      const sheetName = wb.SheetNames[0];
      const ws = wb.Sheets[sheetName];
      rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    } catch {
      return NextResponse.json({ error: 'File Excel tidak dapat dibaca. Pastikan format file benar.' }, { status: 400 });
    }
    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'File Excel kosong.' }, { status: 400 });
    }

    // ==== Validasi kolom: cari baris header yang memuat "Nama Customer" ====
    let headerIdx = -1;
    let nameCol = -1;
    let addrCol = -1;
    let phoneCol = -1;
    for (let i = 0; i < Math.min(rows.length, 10); i++) {
      const cells = (rows[i] || []).map((c) => collapseWs(c).toLowerCase());
      const ni = cells.findIndex((c) => c === 'nama customer' || c === 'nama');
      if (ni >= 0) {
        headerIdx = i;
        nameCol = ni;
        addrCol = cells.findIndex((c) => c.startsWith('alamat'));
        phoneCol = cells.findIndex((c) => c.includes('telepon') || c.includes('telp') || c.includes('phone'));
        break;
      }
    }
    if (headerIdx < 0) {
      return NextResponse.json(
        { error: 'Kolom "Nama Customer" tidak ditemukan. Gunakan template Excel yang disediakan.' },
        { status: 400 }
      );
    }

    // ==== Ambil seluruh normalized name di DB untuk deteksi duplikat ====
    const dbCustomers = await prisma.customer.findMany({
      select: { id: true, customerName: true, normalizedName: true, address: true, phoneNumber: true, isArchived: true },
    });
    const dbMap = new Map(dbCustomers.map((c) => [c.normalizedName, c]));

    // ==== Parse & klasifikasi baris ====
    const parsed = [];
    const fileSeen = new Set();
    for (let i = headerIdx + 1; i < rows.length; i++) {
      const row = rows[i] || [];
      if (row.length > MAX_ROWS * 4) break;
      const name = collapseWs(row[nameCol]);
      const address = addrCol >= 0 ? collapseWs(row[addrCol]) : '';
      const phone = phoneCol >= 0 ? collapseWs(row[phoneCol]) : '';
      if (!name && !address && !phone) continue; // baris kosong dilewati
      if (!name) {
        parsed.push({ no: parsed.length + 1, name: '', address, phone, status: 'invalid', reason: 'Nama customer kosong' });
        continue;
      }
      if (phone && !isValidPhone(phone)) {
        parsed.push({ no: parsed.length + 1, name, address, phone, status: 'invalid', reason: 'Nomor telepon tidak valid (3-100 karakter: angka, spasi, +, -, titik, kurung, /, &, koma)' });
        continue;
      }
      if (parsed.length >= MAX_ROWS) {
        parsed.push({ no: parsed.length + 1, name, address, phone, status: 'invalid', reason: `Melebihi batas ${MAX_ROWS} baris` });
        continue;
      }
      const normalized = normalizeName(name);
      if (fileSeen.has(normalized)) {
        parsed.push({ no: parsed.length + 1, name, address, phone, status: 'duplicate', reason: 'Duplikat dalam file', existing: dbMap.get(normalized) || null });
        continue;
      }
      fileSeen.add(normalized);
      const inDb = dbMap.get(normalized);
      if (inDb && !inDb.isArchived) {
        parsed.push({ no: parsed.length + 1, name, address, phone, status: 'duplicate', reason: 'Sudah ada di database', existing: { id: inDb.id, customerName: inDb.customerName, address: inDb.address, phoneNumber: inDb.phoneNumber } });
        continue;
      }
      parsed.push({ no: parsed.length + 1, name, address, phone, status: 'new' });
    }

    const summary = {
      total: parsed.length,
      newCount: parsed.filter((r) => r.status === 'new').length,
      duplicateCount: parsed.filter((r) => r.status === 'duplicate').length,
      invalidCount: parsed.filter((r) => r.status === 'invalid').length,
    };

    if (mode === 'preview') {
      return NextResponse.json({ mode: 'preview', ...summary, rows: parsed.slice(0, 500) });
    }

    // ==== Commit dalam SATU transaksi database ====
    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    const adminName = auth.user.fullName;

    await prisma.$transaction(async (tx) => {
      for (const r of parsed) {
        try {
          if (r.status === 'new') {
            const existingArchived = await tx.customer.findUnique({ where: { normalizedName: normalizeName(r.name) } });
            if (existingArchived && existingArchived.isArchived) {
              await tx.customer.update({
                where: { id: existingArchived.id },
                data: {
                  customerName: r.name,
                  address: r.address || existingArchived.address,
                  phoneNumber: r.phone || existingArchived.phoneNumber,
                  isArchived: false,
                  deletedAt: null,
                  updatedBy: adminName,
                },
              });
            } else {
              await tx.customer.create({
                data: {
                  customerName: r.name,
                  normalizedName: normalizeName(r.name),
                  address: r.address || null,
                  phoneNumber: r.phone || null,
                  createdBy: adminName,
                  updatedBy: adminName,
                },
              });
            }
            createdCount++;
          } else if (r.status === 'duplicate') {
            const hasAddr = Boolean(r.address);
            const hasPhone = Boolean(r.phone);
            const addrChanged = hasAddr && r.address !== collapseWs(r.existing?.address ?? '');
            const phoneChanged = hasPhone && r.phone !== collapseWs(r.existing?.phoneNumber ?? '');
            if (updateExisting && (addrChanged || phoneChanged) && r.existing?.id) {
              await tx.customer.update({
                where: { id: r.existing.id },
                data: {
                  ...(addrChanged ? { address: r.address } : {}),
                  ...(phoneChanged ? { phoneNumber: r.phone } : {}),
                  updatedBy: adminName,
                },
              });
              const changes = [addrChanged && 'ADDRESS', phoneChanged && 'PHONE'].filter(Boolean).join(',');
              const actionMap = { ADDRESS: 'UPDATE_ADDRESS', PHONE: 'UPDATE_PHONE', 'ADDRESS,PHONE': 'UPDATE_ADDRESS_PHONE' };
              await tx.customerLog.create({
                data: {
                  customerId: r.existing.id,
                  action: actionMap[changes] || 'UPDATE_ADDRESS',
                  oldAddress: addrChanged ? r.existing.address || '(kosong)' : null,
                  newAddress: addrChanged ? r.address : null,
                  oldPhone: phoneChanged ? r.existing.phoneNumber || '(kosong)' : null,
                  newPhone: phoneChanged ? r.phone : null,
                  changedBy: adminName,
                },
              });
              updatedCount++;
            } else {
              skippedCount++;
            }
          } else {
            failedCount++;
          }
        } catch (rowErr) {
          failedCount++;
          console.error('import row error:', rowErr);
        }
      }
    });

    const result = { mode: 'commit', ...summary, createdCount, updatedCount, skippedCount, failedCount };
    await logActivity(
      auth.user.id,
      ACT.CUSTOMER_IMPORT,
      `Import customer dari file "${file.name}"`,
      null,
      JSON.stringify(result)
    );
    return NextResponse.json(result);
  } catch (e) {
    console.error('customers import error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server saat import.' }, { status: 500 });
  }
}
