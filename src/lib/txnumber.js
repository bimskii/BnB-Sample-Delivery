// Helper untuk menghasilkan nomor transaksi unik: BNBSPL/YYYYMMDD/0001
import { prisma } from './prisma';
import { formatTransactionNumber } from './utils';

// Pratinjau nomor berikutnya TANPA menaikkan urutan.
export async function previewTransactionNumber(ymd) {
  const row = await prisma.transactionSequence.findUnique({ where: { date: ymd } });
  return formatTransactionNumber(ymd, (row?.seq ?? 0) + 1);
}

// Alokasi nomor di dalam transaksi database (atomik, anti-duplikat).
export async function allocateTransactionNumber(tx, ymd) {
  const row = await tx.transactionSequence.upsert({
    where: { date: ymd },
    create: { date: ymd, seq: 1 },
    update: { seq: { increment: 1 } },
  });
  return formatTransactionNumber(ymd, row.seq);
}
