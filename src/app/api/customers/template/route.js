import { requireAdmin } from '@/lib/auth';
import { newWorkbook, styleHeaderRow, autoWidth, xlsxResponse } from '@/lib/excel';

export const dynamic = 'force-dynamic';

// Template Excel untuk import customer (khusus Admin)
export async function GET(req) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.res;
  try {
    const wb = newWorkbook();
    const ws = wb.addWorksheet('Template');
    const headerRow = ws.addRow(['No', 'Nama Customer', 'Alamat Customer', 'No. Telepon']);
    styleHeaderRow(headerRow);
    ws.addRow([1, 'PT ABC Indonesia', 'Jl. Industri Raya No. 10, Jakarta', '0812-3456-7890']);
    ws.addRow([2, 'PT XYZ Indonesia', 'Kawasan Industri MM2100, Bekasi', '(021) 555-1234']);
    ws.addRow([3, 'PT DEF Indonesia', 'Jl. Raya Tangerang No. 25', '']);
    autoWidth(ws, [6, 40, 60, 20]);
    const buffer = await wb.xlsx.writeBuffer();
    return xlsxResponse(buffer, 'template-import-customer.xlsx');
  } catch (e) {
    console.error('template error:', e);
    return new Response(JSON.stringify({ error: 'Terjadi kesalahan server.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
