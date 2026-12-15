import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { resolveReportRange } from '@/lib/reports';
import { collapseWs, isValidYMD, ymdToDate, addDaysYMD, courierLabel } from '@/lib/utils';
import { newWorkbook, styleHeaderRow, autoWidth, xlsxResponse } from '@/lib/excel';
import { formatDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

// Export laporan pengiriman ke Excel (khusus Admin)
export async function GET(req) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.res;
  try {
    const sp = new URL(req.url).searchParams;
    const { from, to } = resolveReportRange(sp);
    const userId = parseInt(sp.get('userId') || '', 10);
    const customerId = parseInt(sp.get('customerId') || '', 10);
    const courier = sp.get('courier');
    const courierService = sp.get('courierService');

    const AND = [{ shipmentDate: { gte: ymdToDate(from), lt: ymdToDate(addDaysYMD(to, 1)) } }];
    if (userId) AND.push({ userId });
    if (customerId) AND.push({ customerId });
    if (courier === 'TIKI' || courier === 'FADIL') AND.push({ courier });
    if (courier === 'TIKI' && (courierService === 'REGULER' || courierService === 'ONS')) AND.push({ courierService });

    const rows = await prisma.shipment.findMany({
      where: { AND },
      include: { user: { select: { fullName: true } }, items: true },
      orderBy: [{ shipmentDate: 'asc' }, { id: 'asc' }],
    });

    const tikiReguler = rows.filter((r) => r.courier === 'TIKI' && r.courierService === 'REGULER').length;
    const tikiOns = rows.filter((r) => r.courier === 'TIKI' && r.courierService === 'ONS').length;
    const fadil = rows.filter((r) => r.courier === 'FADIL').length;

    const wb = newWorkbook();
    const ws = wb.addWorksheet('Laporan');

    ws.mergeCells('A1:H1');
    ws.getCell('A1').value = 'B&B SAMPLE DELIVERY';
    ws.getCell('A1').font = { bold: true, size: 16 };
    ws.getCell('A1').alignment = { horizontal: 'center' };
    ws.mergeCells('A2:H2');
    ws.getCell('A2').value = 'LAPORAN PENGIRIMAN SAMPEL';
    ws.getCell('A2').font = { bold: true, size: 12 };
    ws.getCell('A2').alignment = { horizontal: 'center' };
    ws.mergeCells('A3:H3');
    ws.getCell('A3').value = `Periode: ${formatDate(from)} s/d ${formatDate(to)}`;
    ws.getCell('A3').alignment = { horizontal: 'center' };
    ws.addRow([]);
    ws.addRow([`Total Pengiriman: ${rows.length}`, '', `TIKI Reguler: ${tikiReguler}`, '', `TIKI ONS: ${tikiOns}`, '', `Artasindo: ${fadil}`]);
    ws.addRow([]);

    const headerRow = ws.addRow(['No', 'Nomor Transaksi', 'Tanggal', 'Pengirim', 'Customer', 'Ekspedisi', 'Nama Penerima', 'Barang Sampel', 'No. Resi']);
    styleHeaderRow(headerRow);
    rows.forEach((r, idx) => {
      ws.addRow([
        idx + 1,
        r.transactionNumber,
        formatDate(r.shipmentDate),
        r.user.fullName,
        r.customerNameSnapshot,
        courierLabel(r.courier, r.courierService),
        r.recipientName,
        r.items.map((i, n) => `${n + 1}. ${i.itemName}`).join('; '),
        r.fadilResiNumber || '-',
      ]);
    });
    ws.addRow([]);
    const totalRow = ws.addRow(['', '', '', '', '', `TOTAL: ${rows.length} pengiriman`, '', '', '']);
    totalRow.font = { bold: true };

    autoWidth(ws, [5, 22, 12, 18, 26, 14, 20, 45, 16]);
    ws.views = [{ state: 'frozen', ySplit: 7 }];

    const buffer = await wb.xlsx.writeBuffer();
    return xlsxResponse(buffer, `laporan-pengiriman-${from}-sd-${to}.xlsx`);
  } catch (e) {
    console.error('reports export error:', e);
    return new Response(JSON.stringify({ error: 'Terjadi kesalahan server.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
