import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { collapseWs, isValidYMD, ymdToDate, addDaysYMD, courierLabel, itemTypeLabel } from '@/lib/utils';
import { newWorkbook, styleHeaderRow, autoWidth, xlsxResponse } from '@/lib/excel';
import { formatDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

// Export Excel seluruh data pengiriman (khusus Admin)
export async function GET(req) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.res;
  try {
    const sp = new URL(req.url).searchParams;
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
    if (courier === 'TIKI' && (service === 'REGULER' || service === 'ONS')) AND.push({ courierService: service });
    const itemType = sp.get('itemType');
    if (['ZIPPER', 'BENANG', 'LAINNYA'].includes(itemType)) AND.push({ itemType });

    const rows = await prisma.shipment.findMany({
      where: AND.length ? { AND } : {},
      include: {
        user: { select: { fullName: true } },
        items: true,
      },
      orderBy: [{ shipmentDate: 'desc' }, { id: 'desc' }],
    });

    const wb = newWorkbook();
    const ws = wb.addWorksheet('Data Pengiriman');
    ws.mergeCells('A1:L1');
    ws.getCell('A1').value = 'B&B SAMPLE DELIVERY - DATA PENGIRIMAN SAMPEL';
    ws.getCell('A1').font = { bold: true, size: 14 };
    ws.getCell('A1').alignment = { horizontal: 'center' };

    const headers = ['No', 'Nomor Transaksi', 'Tanggal', 'Pengirim', 'Customer', 'Alamat Tujuan', 'Ekspedisi', 'Nama Penerima', 'Jenis Barang', 'Barang Sampel', 'No. Resi', 'Dibuat Pada'];
    const headerRow = ws.addRow(headers);
    styleHeaderRow(headerRow);

    rows.forEach((r, idx) => {
      ws.addRow([
        idx + 1,
        r.transactionNumber,
        formatDate(r.shipmentDate),
        r.user.fullName,
        r.customerNameSnapshot,
        r.addressSnapshot,
        courierLabel(r.courier, r.courierService),
        r.recipientName,
        itemTypeLabel(r.itemType, r.itemTypeOther),
        r.items.map((i, n) => `${n + 1}. ${i.itemName}`).join('; '),
        r.fadilResiNumber || '-',
        formatDate(r.createdAt) + ' ' + String(r.createdAt).slice(11, 16),
      ]);
    });

    autoWidth(ws, [5, 22, 12, 18, 26, 40, 14, 20, 14, 45, 16, 18]);
    ws.views = [{ state: 'frozen', ySplit: 2 }];

    const buffer = await wb.xlsx.writeBuffer();
    return xlsxResponse(buffer, `data-pengiriman-${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (e) {
    console.error('shipments export error:', e);
    return new Response(JSON.stringify({ error: 'Terjadi kesalahan server.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
