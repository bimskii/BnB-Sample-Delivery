import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { previewTransactionNumber } from '@/lib/txnumber';
import { isValidYMD, todayYMD } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.res;
  try {
    const date = new URL(req.url).searchParams.get('date') || todayYMD();
    if (!isValidYMD(date)) {
      return NextResponse.json({ error: 'Tanggal tidak valid.' }, { status: 400 });
    }
    const number = await previewTransactionNumber(date);
    return NextResponse.json({ number });
  } catch (e) {
    console.error('next-number error:', e);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
