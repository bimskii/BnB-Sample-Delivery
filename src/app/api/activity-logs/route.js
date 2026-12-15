import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { collapseWs } from '@/lib/utils';

export const dynamic = 'force-dynamic';

// Activity Log (khusus Admin)
export async function GET(req) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.res;
  try {
    const sp = new URL(req.url).searchParams;
    const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);
    const pageSize = Math.min(100, Math.max(5, parseInt(sp.get('pageSize') || '20', 10) || 20));
    const type = collapseWs(sp.get('type'));
    const userId = parseInt(sp.get('userId') || '', 10);
    const search = collapseWs(sp.get('search'));

    const where = {};
    if (type) where.activityType = type;
    if (userId) where.userId = userId;
    if (search) where.description = { contains: search };

    const [rows, total] = await prisma.$transaction([
      prisma.activityLog.findMany({
        where,
        include: { user: { select: { fullName: true, username: true, role: true } } },
        orderBy: { id: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.activityLog.count({ where }),
    ]);

    return NextResponse.json({
      data: rows,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (e) {
    console.error('activity-logs error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
