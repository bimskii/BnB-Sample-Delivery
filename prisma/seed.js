/* Seed data awal untuk B&B SAMPLE DELIVERY (CommonJS) */
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const collapse = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const norm = (s) => collapse(s).toLowerCase();
const pad = (n, w = 4) => String(n).padStart(w, '0');

function daysAgoYMD(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function ymdToDate(ymd) {
  return new Date(`${ymd}T00:00:00.000Z`);
}

async function upsertUser({ fullName, username, password, role }) {
  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) return existing;
  return prisma.user.create({
    data: {
      fullName,
      username,
      passwordHash: await bcrypt.hash(password, 10),
      role,
    },
  });
}

async function upsertCustomer({ name, address, by }) {
  const existing = await prisma.customer.findUnique({ where: { normalizedName: norm(name) } });
  if (existing) return existing;
  return prisma.customer.create({
    data: { customerName: collapse(name), normalizedName: norm(name), address, createdBy: by },
  });
}

async function main() {
  console.log('Seeding data awal...');

  // === Akun ===
  const admin = await upsertUser({
    fullName: 'Administrator B&B',
    username: 'admin',
    password: 'admin123',
    role: 'ADMIN',
  });
  const budi = await upsertUser({
    fullName: 'Budi Santoso',
    username: 'budi',
    password: 'user123',
    role: 'USER',
  });
  const sari = await upsertUser({
    fullName: 'Sari Wijaya',
    username: 'sari',
    password: 'user123',
    role: 'USER',
  });

  // === Customer contoh ===
  const c1 = await upsertCustomer({ name: 'PT ABC Indonesia', address: 'Jl. Industri Raya No. 10, Jakarta', by: 'Administrator B&B' });
  const c2 = await upsertCustomer({ name: 'PT XYZ Indonesia', address: 'Kawasan Industri MM2100, Bekasi', by: 'Administrator B&B' });
  const c3 = await upsertCustomer({ name: 'PT DEF Indonesia', address: 'Jl. Raya Tangerang No. 25', by: 'Administrator B&B' });
  const c4 = await upsertCustomer({ name: 'CV Maju Jaya', address: 'Jl. Kalimalang Raya No. 8, Bekasi Timur', by: 'Administrator B&B' });
  const c5 = await upsertCustomer({ name: 'PT Sinar Logam Sejahtera', address: 'Jl. Cikarang Barat Raya No. 45, Bekasi', by: 'Administrator B&B' });
  const c6 = await upsertCustomer({ name: 'PT Kimia Prima Nusantara', address: '', by: 'Administrator B&B' });

  // === Pengiriman contoh (hanya jika tabel masih kosong) ===
  const shipmentCount = await prisma.shipment.count();
  if (shipmentCount === 0) {
    const demo = [
      { ago: 14, user: budi, cust: c1, courier: 'TIKI', svc: 'REGULER', resi: null, rcpt: 'Andi Pratama', items: ['Sample Product A', 'Sample Material B'] },
      { ago: 12, user: sari, cust: c2, courier: 'FADIL', svc: null, resi: 'FDL-2201', rcpt: 'Rina Kartika', items: ['Sample Product C'] },
      { ago: 10, user: budi, cust: c3, courier: 'TIKI', svc: 'ONS', resi: null, rcpt: 'Dewi Lestari', items: ['Sample Product D', 'Sample Material E', 'Sample Product F'] },
      { ago: 8, user: sari, cust: c1, courier: 'TIKI', svc: 'REGULER', resi: null, rcpt: 'Andi Pratama', items: ['Sample Material G'] },
      { ago: 7, user: budi, cust: c4, courier: 'FADIL', svc: null, resi: 'FDL-2288', rcpt: 'Hendra Gunawan', items: ['Sample Product H', 'Sample Product I'] },
      { ago: 5, user: sari, cust: c5, courier: 'TIKI', svc: 'ONS', resi: null, rcpt: 'Siti Aminah', items: ['Sample Material J'] },
      { ago: 4, user: budi, cust: c2, courier: 'TIKI', svc: 'REGULER', resi: null, rcpt: 'Rina Kartika', items: ['Sample Product K'] },
      { ago: 3, user: sari, cust: c6, courier: 'FADIL', svc: null, resi: 'FDL-2310', rcpt: 'Bambang Setyo', items: ['Sample Product L', 'Sample Material M'] },
      { ago: 2, user: budi, cust: c1, courier: 'TIKI', svc: 'ONS', resi: null, rcpt: 'Andi Pratama', items: ['Sample Product N'] },
      { ago: 1, user: sari, cust: c4, courier: 'TIKI', svc: 'REGULER', resi: null, rcpt: 'Hendra Gunawan', items: ['Sample Material O', 'Sample Product P', 'Sample Material Q'] },
      { ago: 0, user: budi, cust: c3, courier: 'FADIL', svc: null, resi: 'FDL-2355', rcpt: 'Dewi Lestari', items: ['Sample Product R'] },
      { ago: 0, user: sari, cust: c5, courier: 'TIKI', svc: 'REGULER', resi: null, rcpt: 'Siti Aminah', items: ['Sample Material S', 'Sample Product T'] },
    ];

    for (const d of demo) {
      const ymd = daysAgoYMD(d.ago);
      const row = await prisma.transactionSequence.upsert({
        where: { date: ymd },
        create: { date: ymd, seq: 1 },
        update: { seq: { increment: 1 } },
      });
      await prisma.shipment.create({
        data: {
          transactionNumber: `BNBSPL/${ymd.replace(/-/g, '')}/${pad(row.seq)}`,
          userId: d.user.id,
          customerId: d.cust.id,
          shipmentDate: ymdToDate(ymd),
          customerNameSnapshot: d.cust.customerName,
          addressSnapshot: d.cust.address || '',
          courier: d.courier,
          courierService: d.svc,
          fadilResiNumber: d.resi,
          recipientName: d.rcpt,
          items: { create: d.items.map((itemName) => ({ itemName })) },
        },
      });
    }
    console.log(`  ${demo.length} pengiriman contoh dibuat.`);
  }

  console.log('');
  console.log('=== Seed selesai. Akun default: ===');
  console.log('  ADMIN : admin / admin123');
  console.log('  USER  : budi  / user123');
  console.log('  USER  : sari  / user123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
