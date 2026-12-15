import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { todayYMD, ymdToDate, addDaysYMD } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function countShipmentDate(rows, ymd) {
  return rows.filter((r) => String(r.shipmentDate).slice(0, 10) === ymd).length;
}

export async function GET(req) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.res;

  try {
    const today = todayYMD();
    const todayStart = ymdToDate(today);
    const todayEnd = ymdToDate(addDaysYMD(today, 1));
    const monthStart = ymdToDate(`${today.slice(0, 7)}-01`);
    const y = parseInt(today.slice(0, 4), 10);
    const m = parseInt(today.slice(5, 7), 10);
    const monthEnd = new Date(Date.UTC(y, m, 1));

    if (auth.user.role === 'ADMIN') {
      const [total, todayCount, monthCount, tiki, fadil, customers, activeUsers] =
        await Promise.all([
          prisma.shipment.count(),
          prisma.shipment.count({ where: { shipmentDate: { gte: todayStart, lt: todayEnd } } }),
          prisma.shipment.count({ where: { shipmentDate: { gte: monthStart, lt: monthEnd } } }),
          prisma.shipment.count({ where: { courier: 'TIKI' } }),
          prisma.shipment.count({ where: { courier: 'FADIL' } }),
          prisma.customer.count({ where: { isArchived: false } }),
          prisma.user.count({ where: { isActive: true } }),
        ]);

      // Grafik harian: 14 hari terakhir
      const dailyStart = ymdToDate(addDaysYMD(today, -13));
      const dateRows = await prisma.shipment.findMany({
        where: { shipmentDate: { gte: dailyStart } },
        select: { shipmentDate: true },
      });
      const daily = [];
      for (let i = 13; i >= 0; i--) {
        const ymd = addDaysYMD(today, -i);
        const [dd, mm] = [ymd.slice(8, 10), ymd.slice(5, 7)];
        daily.push({ label: `${dd}/${mm}`, ymd, value: countShipmentDate(dateRows, ymd) });
      }

      // Grafik bulanan: 12 bulan terakhir
      const monthlyStart = new Date(Date.UTC(y, m - 12, 1));
      const monthRows = await prisma.shipment.findMany({
        where: { shipmentDate: { gte: monthlyStart } },
        select: { shipmentDate: true },
      });
      const monthly = [];
      for (let i = 11; i >= 0; i--) {
        const mm = new Date(Date.UTC(y, m - 1 - i, 1));
        const key = `${mm.getUTCFullYear()}-${String(mm.getUTCMonth() + 1).padStart(2, '0')}`;
        const value = monthRows.filter((r) => String(r.shipmentDate).slice(0, 7) === key).length;
        monthly.push({ label: MONTHS[mm.getUTCMonth()], ym: key, value });
      }

      const recent = await prisma.shipment.findMany({
        take: 6,
        orderBy: [{ shipmentDate: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          transactionNumber: true,
          shipmentDate: true,
          customerNameSnapshot: true,
          courier: true,
          courierService: true,
          recipientName: true,
          user: { select: { fullName: true } },
        },
      });

      return NextResponse.json({
        role: 'ADMIN',
        stats: { total, today: todayCount, month: monthCount, tiki, fadil, customers, activeUsers },
        daily,
        monthly,
        recent,
      });
    }

    // USER
    const uid = auth.user.id;
    const [mine, total, todayCount, monthCount, customers] = await Promise.all([
      prisma.shipment.count({ where: { userId: uid } }),
      prisma.shipment.count(),
      prisma.shipment.count({ where: { shipmentDate: { gte: todayStart, lt: todayEnd } } }),
      prisma.shipment.count({ where: { shipmentDate: { gte: monthStart, lt: monthEnd } } }),
      prisma.customer.count({ where: { isArchived: false } }),
    ]);
    const recent = await prisma.shipment.findMany({
      where: { userId: uid },
      take: 6,
      orderBy: [{ shipmentDate: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        transactionNumber: true,
        shipmentDate: true,
        customerNameSnapshot: true,
        courier: true,
        courierService: true,
        recipientName: true,
      },
    });

    return NextResponse.json({
      role: 'USER',
      stats: { mine, total, today: todayCount, month: monthCount, customers },
      recent,
    });
  } catch (e) {
    console.error('dashboard error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
