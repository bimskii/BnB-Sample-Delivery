import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { newWorkbook, styleHeaderRow, autoWidth, xlsxResponse } from '@/lib/excel';

export const dynamic = 'force-dynamic';

// Export database customer ke Excel (khusus Admin)
export async function GET(req) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.res;
  try {
    const customers = await prisma.customer.findMany({
      where: { isArchived: false },
      include: { _count: { select: { shipments: true } } },
      orderBy: { customerName: 'asc' },
    });

    const wb = newWorkbook();
    const ws = wb.addWorksheet('Customer');
    const headerRow = ws.addRow(['No', 'Nama Customer', 'Alamat Customer', 'No. Telepon', 'Jumlah Pengiriman']);
    styleHeaderRow(headerRow);
    customers.forEach((c, i) => {
      ws.addRow([i + 1, c.customerName, c.address || '', c.phoneNumber || '', c._count.shipments]);
    });
    autoWidth(ws, [6, 40, 60, 20, 18]);
    ws.views = [{ state: 'frozen', ySplit: 1 }];

    const buffer = await wb.xlsx.writeBuffer();
    return xlsxResponse(buffer, `master-customer-${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (e) {
    console.error('customers export error:', e);
    return new Response(JSON.stringify({ error: 'Terjadi kesalahan server.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
