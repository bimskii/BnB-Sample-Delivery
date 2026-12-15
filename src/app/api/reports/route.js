import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { resolveReportRange } from '@/lib/reports';
import { collapseWs, isValidYMD, ymdToDate, addDaysYMD, todayYMD } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const auth = await requireAdmin(req); // Laporan khusus Admin
  if (!auth.ok) return auth.res;
  try {
    const sp = new URL(req.url).searchParams;
    const { from, to, month, year } = resolveReportRange(sp);
    const userId = parseInt(sp.get('userId') || '', 10);
    const customerId = parseInt(sp.get('customerId') || '', 10);
    const courier = sp.get('courier');
    const courierService = sp.get('courierService');

    const AND = [{ shipmentDate: { gte: ymdToDate(from), lt: ymdToDate(addDaysYMD(to, 1)) } }];
    if (userId) AND.push({ userId });
    if (customerId) AND.push({ customerId });
    if (courier === 'TIKI' || courier === 'FADIL') AND.push({ courier });
    if (courier === 'TIKI' && (courierService === 'REGULER' || courierService === 'ONS')) {
      AND.push({ courierService });
    }
    const where = { AND };

    const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);
    const pageSize = Math.min(100, Math.max(5, parseInt(sp.get('pageSize') || '15', 10) || 15));

    const summaryRows = await prisma.shipment.findMany({
      where,
      select: { courier: true, courierService: true },
    });
    const summary = {
      total: summaryRows.length,
      tikiReguler: summaryRows.filter((r) => r.courier === 'TIKI' && r.courierService === 'REGULER').length,
      tikiOns: summaryRows.filter((r) => r.courier === 'TIKI' && r.courierService === 'ONS').length,
      fadil: summaryRows.filter((r) => r.courier === 'FADIL').length,
    };

    const [rows, total] = await prisma.$transaction([
      prisma.shipment.findMany({
        where,
        include: { user: { select: { fullName: true } }, items: true },
        orderBy: [{ shipmentDate: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.shipment.count({ where }),
    ]);

    return NextResponse.json({
      filters: { from, to, month, year, userId: userId || null, customerId: customerId || null, courier: courier || null, courierService: courierService || null },
      summary,
      data: rows,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (e) {
    console.error('reports error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
