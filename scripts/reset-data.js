/* Reset data untuk B&B SAMPLE DELIVERY (CommonJS)
 * Mengosongkan: master customer, data pengiriman (termasuk barang sampel &
 * log customer), log aktivitas, dan urutan nomor transaksi (kembali ke 0001).
 * Akun user TIDAK dihapus. Selalu membuat backup otomatis sebelum menghapus.
 *
 * Jalankan:  npm run db:reset-data        (atau: node scripts/reset-data.js)
 * Otomatis tanpa konfirmasi (untuk scripting):  node scripts/reset-data.js --auto
 *
 * CATATAN: matikan server dulu (MATIKAN-SERVER.bat) sebelum reset agar
 * database tidak sedang dipakai proses lain.
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const ROOT_DIR = path.join(__dirname, '..');
const PRISMA_DIR = path.join(ROOT_DIR, 'prisma');
const BACKUP_DIR = path.join(PRISMA_DIR, 'backups');

// Ikuti format DATABASE_URL (mis. "file:./dev.db"), relatif terhadap folder prisma/
const dbUrl = process.env.DATABASE_URL || 'file:./dev.db';
const DB_PATH = path.resolve(PRISMA_DIR, dbUrl.replace(/^file:/, ''));

function stamp(d = new Date()) {
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

async function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    return await new Promise((resolve) => rl.question(question, resolve));
  } finally {
    rl.close();
  }
}

async function main() {
  if (!fs.existsSync(DB_PATH)) {
    throw new Error(`Database tidak ditemukan: ${DB_PATH}`);
  }

  const counts = {
    shipments: await prisma.shipment.count(),
    customers: await prisma.customer.count(),
    logs: await prisma.activityLog.count(),
  };

  console.log('============================================');
  console.log('  B&B SAMPLE DELIVERY - RESET DATA');
  console.log('============================================');
  console.log('');
  console.log('Data yang akan DIHAPUS PERMANEN:');
  console.log(`  - Data pengiriman   : ${counts.shipments} transaksi (termasuk barang sampel & log customer)`);
  console.log(`  - Master customer   : ${counts.customers} customer`);
  console.log(`  - Log aktivitas     : ${counts.logs} catatan`);
  console.log('  - Nomor transaksi   : direset, input berikutnya mulai dari 0001 lagi');
  console.log('');
  console.log('Yang TETAP disimpan: akun user (login), dan salinan backup');
  console.log('otomatis di folder prisma/backups/.');
  console.log('');

  const auto = process.argv.includes('--auto');
  if (!auto) {
    const answer = await ask('Ketik YA untuk melanjutkan reset (huruf besar): ');
    if (answer.trim() !== 'YA') {
      console.log('');
      console.log('Dibatalkan. Tidak ada data yang dihapus.');
      return;
    }
  }

  // ==== 1. Backup otomatis sebelum menghapus ====
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const backupPath = path.join(BACKUP_DIR, `backup-${stamp()}.db`);
  fs.copyFileSync(DB_PATH, backupPath);
  console.log('');
  console.log(`Backup otomatis dibuat: ${path.relative(ROOT_DIR, backupPath)}`);

  // ==== 2. Hapus data (urutan aman untuk relasi) ====
  const [items, shipments, customerLogs, customers, activityLogs, sequences] = await prisma.$transaction([
    prisma.shipmentItem.deleteMany(),
    prisma.shipment.deleteMany(),
    prisma.customerLog.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.activityLog.deleteMany(),
    prisma.transactionSequence.deleteMany(),
  ]);

  console.log('');
  console.log('Reset selesai:');
  console.log(`  - Barang sampel dihapus : ${items.count}`);
  console.log(`  - Pengiriman dihapus    : ${shipments.count}`);
  console.log(`  - Log customer dihapus  : ${customerLogs.count}`);
  console.log(`  - Customer dihapus      : ${customers.count}`);
  console.log(`  - Log aktivitas dihapus : ${activityLogs.count}`);
  console.log(`  - Urutan nomor direset  : ${sequences.count} entri`);
  console.log('');
  console.log('Database sudah kosong. Pengiriman berikutnya akan memakai nomor');
  console.log('transaksi mulai dari 0001 lagi.');
  console.log('');
  console.log('Untuk memulihkan data: matikan server, salin file backup dari');
  console.log('prisma/backups/ menimpa prisma/dev.db, lalu nyalakan server lagi.');
}

main()
  .catch((e) => {
    console.error('');
    console.error('Reset gagal:', e.message || e);
    console.error('Data tidak diubah. Salinan backup (bila sempat dibuat) tetap ada di prisma/backups/.');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
