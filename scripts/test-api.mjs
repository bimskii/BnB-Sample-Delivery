/* Automated API tests for B&B SAMPLE DELIVERY (run: npm run test:api) */
const BASE = process.env.BASE_URL || 'http://localhost:3000';

let pass = 0;
let fail = 0;
const failures = [];

function check(name, cond, extra = '') {
  if (cond) {
    pass++;
    console.log(`  PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`  FAIL  ${name} ${extra}`);
  }
}

async function req(path, { method = 'GET', body, cookies = {}, formData } = {}) {
  const headers = {};
  if (body && !formData) headers['Content-Type'] = 'application/json';
  if (cookies.t) headers['Cookie'] = `bb_session=${cookies.t}`;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: formData ?? (body ? JSON.stringify(body) : undefined),
    redirect: 'manual',
  });
  let data = null;
  try {
    data = await res.json();
  } catch {}
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) {
    const m = setCookie.match(/bb_session=([^;]+)/);
    if (m) cookies.t = m[1];
  }
  return { status: res.status, data };
}

const fs = await import('fs');
const path = await import('path');

async function main() {
  console.log(`Testing against ${BASE}\n`);

  // ============ 1. LOGIN ADMIN & USER ============
  console.log('1. Autentikasi (Login Admin & User)');
  const bad = await req('/api/auth/login', { method: 'POST', body: { username: 'admin', password: 'salah' } });
  check('Login dengan password salah ditolak (401)', bad.status === 401);

  const admin = {};
  const adminLogin = await req('/api/auth/login', { method: 'POST', body: { username: 'admin', password: 'admin123' }, cookies: admin });
  check('Login admin berhasil', adminLogin.status === 200 && adminLogin.data?.user?.role === 'ADMIN');

  const user = {};
  const userLogin = await req('/api/auth/login', { method: 'POST', body: { username: 'budi', password: 'user123' }, cookies: user });
  check('Login user (budi) berhasil', userLogin.status === 200 && userLogin.data?.user?.role === 'USER');

  const anon = await req('/api/auth/me');
  check('Akses tanpa login ditolak (401)', anon.status === 401);

  // ============ 2. VALIDASI HAK AKSES (RBAC) ============
  console.log('\n2. Role-Based Access Control');
  const rbac = [];
  rbac.push(['GET /api/users (admin-only)', await req('/api/users', { cookies: user })]);
  rbac.push(['POST /api/customers/import', await req('/api/customers/import', { method: 'POST', formData: new FormData(), cookies: user })]);
  rbac.push(['GET /api/activity-logs', await req('/api/activity-logs', { cookies: user })]);
  rbac.push(['GET /api/reports', await req('/api/reports', { cookies: user })]);
  rbac.push(['DELETE /api/shipments/1', await req('/api/shipments/1', { method: 'DELETE', cookies: user })]);
  rbac.push(['PUT /api/shipments/1', await req('/api/shipments/1', { method: 'PUT', body: {}, cookies: user })]);
  rbac.push(['DELETE /api/customers/1', await req('/api/customers/1', { method: 'DELETE', cookies: user })]);
  rbac.push(['POST /api/users', await req('/api/users', { method: 'POST', body: {}, cookies: user })]);
  for (const [name, r] of rbac) {
    check(`${name} ditolak untuk USER (403)`, r.status === 403, `-> ${r.status}`);
  }
  const adminList = await req('/api/users', { cookies: admin });
  check('GET /api/users diizinkan untuk ADMIN', adminList.status === 200);

  // ============ 3. TAMBAH CUSTOMER OLEH USER + DETEKSI DUPLIKAT ============
  console.log('\n3. Penambahan customer & deteksi duplikat');
  const name1 = `PT Uji Coba ${Date.now()}`;
  const created = await req('/api/customers', {
    method: 'POST',
    body: { customerName: name1, address: 'Jl. Test No. 1, Jakarta' },
    cookies: user,
  });
  check('User dapat menambah customer baru', created.status === 201 && created.data?.customer?.id > 0);
  const customerId = created.data?.customer?.id;

  const dup = await req('/api/customers', {
    method: 'POST',
    body: { customerName: `  ${name1.toLowerCase()}  `, address: '' },
    cookies: user,
  });
  check(
    'Duplikat ditolak (409) tanpa membedakan huruf besar/kecil & spasi',
    dup.status === 409 && dup.data?.existing?.id === customerId
  );

  const noName = await req('/api/customers', { method: 'POST', body: { customerName: '  ' }, cookies: user });
  check('Customer tanpa nama ditolak (400)', noName.status === 400);

  // ============ 4. PENCARIAN CUSTOMER (DROPDOWN AUTOCOMPLETE) ============
  console.log('\n4. Pencarian customer (lookup)');
  const term = name1.split(' ')[2];
  const lookup = await req(`/api/customers?mode=lookup&search=${encodeURIComponent(term)}`, { cookies: user });
  check(
    'Lookup menemukan customer yang baru dibuat',
    lookup.status === 200 && lookup.data?.data?.some((c) => c.id === customerId)
  );

  // ============ 5-7. PENGIRIMAN: AUTO-FILL & SNAPSHOT ALAMAT ============
  console.log('\n5-7. Input pengiriman & snapshot alamat');
  const today = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const ymd = `${today.getFullYear()}-${p(today.getMonth() + 1)}-${p(today.getDate())}`;

  const sh1 = await req('/api/shipments', {
    method: 'POST',
    body: {
      shipmentDate: ymd,
      customerId,
      address: 'Jl. Test No. 1, Jakarta', // sama dengan master
      courier: 'TIKI',
      courierService: 'REGULER',
      recipientName: 'Penerima Uji',
      items: ['Sample Uji A', 'Sample Uji B'],
      addressUpdateMode: 'transaction',
    },
    cookies: user,
  });
  check(
    'User membuat pengiriman TIKI Reguler',
    sh1.status === 201 && sh1.data?.shipment?.transactionNumber?.startsWith(`BNBSPL/${ymd.replace(/-/g, '')}/`)
  );
  const sh1Id = sh1.data?.shipment?.id;
  const no1 = sh1.data?.shipment?.transactionNumber;
  check('Nomor transaksi sesuai format BNBSPL/YYYYMMDD/XXXX', no1 && /^BNBSPL\/\d{8}\/\d{4}$/.test(no1));
  check('Snapshot customer tersimpan', sh1.data?.shipment?.customerNameSnapshot === name1);

  const nextNum = await req(`/api/shipments/next-number?date=${ymd}`, { cookies: user });
  check('Nomor berikutnya bertambah otomatis (tidak duplikat)', nextNum.data?.number !== no1);

  // Pengiriman kedua oleh admin atas nama user lain
  const sh2 = await req('/api/shipments', {
    method: 'POST',
    body: {
      shipmentDate: ymd,
      customerId,
      address: 'Jl. Test No. 1, Jakarta',
      courier: 'FADIL',
      fadilResiNumber: 'FDL-TEST-01',
      recipientName: 'Penerima Uji 2',
      items: ['Sample Uji C'],
      addressUpdateMode: 'transaction',
      senderId: userLogin.data.user.id,
    },
    cookies: admin,
  });
  check('Admin input atas nama User lain', sh2.status === 201 && sh2.data?.shipment?.userId === userLogin.data.user.id);
  check('Ekspedisi Fadil menyimpan resi', sh2.data?.shipment?.fadilResiNumber === 'FDL-TEST-01' && !sh2.data?.shipment?.courierService);
  const sh2Id = sh2.data?.shipment?.id;

  // Customer tanpa alamat
  const nameNoAddr = `PT Tanpa Alamat ${Date.now()}`;
  const custNoAddr = await req('/api/customers', { method: 'POST', body: { customerName: nameNoAddr }, cookies: user });
  const sh3 = await req('/api/shipments', {
    method: 'POST',
    body: {
      shipmentDate: ymd,
      customerId: custNoAddr.data.customer.id,
      address: 'Alamat Isi Manual No. 5',
      courier: 'TIKI',
      courierService: 'ONS',
      recipientName: 'Penerima Tanpa Alamat',
      items: ['Sample D'],
      addressUpdateMode: 'transaction',
    },
    cookies: user,
  });
  check(
    'Pengiriman dengan customer tanpa alamat (isi manual) OK',
    sh3.status === 201 && sh3.data?.shipment?.addressSnapshot === 'Alamat Isi Manual No. 5'
  );

  // ============ 8-10. PERUBAHAN ALAMAT: TRANSAKSI VS MASTER ============
  console.log('\n8-11. Mekanisme perubahan alamat');
  const newAddr = 'Kawasan Industri Uji, Bekasi';

  // Pilihan 1: hanya untuk pengiriman ini
  const shTx = await req('/api/shipments', {
    method: 'POST',
    body: {
      shipmentDate: ymd,
      customerId,
      address: newAddr,
      addressUpdateMode: 'transaction',
      courier: 'TIKI',
      courierService: 'REGULER',
      recipientName: 'Penerima Alamat Tx',
      items: ['Sample Tx'],
    },
    cookies: user,
  });
  const custAfterTx = await req(`/api/customers/${customerId}`, { cookies: user });
  check(
    'Mode "hanya pengiriman ini": snapshot = alamat baru',
    shTx.status === 201 && shTx.data?.shipment?.addressSnapshot === newAddr
  );
  check(
    'Mode "hanya pengiriman ini": alamat MASTER tidak berubah',
    custAfterTx.data?.customer?.address === 'Jl. Test No. 1, Jakarta'
  );

  // Pilihan 2: perbarui master (dari admin)
  const shMaster = await req('/api/shipments', {
    method: 'POST',
    body: {
      shipmentDate: ymd,
      customerId,
      address: newAddr,
      addressUpdateMode: 'master',
      courier: 'FADIL',
      fadilResiNumber: 'FDL-MASTER-1',
      recipientName: 'Penerima Master',
      items: ['Sample Master'],
    },
    cookies: admin,
  });
  const custAfterMaster = await req(`/api/customers/${customerId}`, { cookies: admin });
  check(
    'Mode "perbarui master": alamat master berubah',
    shMaster.status === 201 && custAfterMaster.data?.customer?.address === newAddr
  );
  const shTxDetail = await req(`/api/shipments/${shTx.data.shipment.id}`, { cookies: admin });
  check(
    'Alamat transaksi lama TIDAK berubah setelah master diperbarui',
    shTxDetail.data?.shipment?.addressSnapshot === newAddr // shTx memang sudah alamat baru; cek sh1
  );
  const sh1Detail = await req(`/api/shipments/${sh1Id}`, { cookies: admin });
  check(
    'Snapshot pengiriman pertama tetap alamat lama (Jl. Test No. 1)',
    sh1Detail.data?.shipment?.addressSnapshot === 'Jl. Test No. 1, Jakarta'
  );
  check('Alamat master yang dipulihkan selaras', custAfterMaster.data?.customer?.address === newAddr);

  // Activity log membedakan master vs transaksi
  const logs = await req('/api/activity-logs?pageSize=50', { cookies: admin });
  const logRows = logs.data?.data || [];
  check(
    'Activity log mencatat CUSTOMER_ADDRESS_MASTER (perubahan master)',
    logRows.some((l) => l.activityType === 'CUSTOMER_ADDRESS_MASTER')
  );
  check(
    'Activity log mencatat CUSTOMER_ADDRESS_TX (alamat khusus transaksi)',
    logRows.some((l) => l.activityType === 'CUSTOMER_ADDRESS_TX')
  );

  // ============ 12-13. VALIDASI TIKI & FADIL ============
  console.log('\n12-13. Validasi ekspedisi');
  const noService = await req('/api/shipments', {
    method: 'POST',
    body: { shipmentDate: ymd, customerId, address: 'X', courier: 'TIKI', recipientName: 'R', items: ['A'], addressUpdateMode: 'transaction' },
    cookies: user,
  });
  check('TIKI tanpa layanan ditolak (400)', noService.status === 400);

  const noResi = await req('/api/shipments', {
    method: 'POST',
    body: { shipmentDate: ymd, customerId, address: 'X', courier: 'FADIL', recipientName: 'R', items: ['A'], addressUpdateMode: 'transaction' },
    cookies: user,
  });
  check('Fadil tanpa resi ditolak (400)', noResi.status === 400);

  const tikiWithResi = await req('/api/shipments', {
    method: 'POST',
    body: { shipmentDate: ymd, customerId, address: 'X', courier: 'TIKI', courierService: 'ONS', fadilResiNumber: 'SHOULD-NOT-SAVE', recipientName: 'R', items: ['A'], addressUpdateMode: 'transaction' },
    cookies: user,
  });
  check(
    'Data tidak relevan tidak tersimpan (resi dikosongkan utk TIKI)',
    tikiWithResi.status === 201 && !tikiWithResi.data?.shipment?.fadilResiNumber
  );

  const noItems = await req('/api/shipments', {
    method: 'POST',
    body: { shipmentDate: ymd, customerId, address: 'X', courier: 'TIKI', courierService: 'ONS', recipientName: 'R', items: [], addressUpdateMode: 'transaction' },
    cookies: user,
  });
  check('Pengiriman tanpa barang sampel ditolak (400)', noItems.status === 400);

  // ============ 14. MULTI-ITEM ============
  const multi = await req(`/api/shipments/${sh1Id}`, { cookies: user });
  check('Satu transaksi memiliki beberapa barang sampel', multi.data?.shipment?.items?.length === 2);

  // ============ 15-16. IMPORT EXCEL ============
  console.log('\n15-16. Import Excel customer');
  const XLSX = await import('xlsx');
  const importRows = [
    ['No', 'Nama Customer', 'Alamat Customer'],
    [1, `PT Import Baru 1 ${Date.now()}`, 'Alamat Import 1'],
    [2, `PT Import Baru 2 ${Date.now()}`, 'Alamat Import 2'],
    [3, name1, 'Alamat Baru Import'], // duplikat DB -> opsi update
    [4, '', 'Nama kosong'], // gagal
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(importRows), 'Sheet1');
  const xlsxPath = new URL('./test-import.xlsx', 'file://' + process.cwd().replace(/\\/g, '/')).pathname.replace(/^\/([A-Za-z]:)/, '$1');
  XLSX.writeFile(wb, xlsxPath);
  const fs = await import('fs');
  const xlsxBuffer = fs.readFileSync(xlsxPath);

  async function sendImport(mode, updateExisting) {
    const fd = new FormData();
    fd.append('file', new Blob([xlsxBuffer]), 'test-import.xlsx');
    fd.append('mode', mode);
    fd.append('updateExisting', updateExisting ? '1' : '0');
    return req('/api/customers/import', { method: 'POST', formData: fd, cookies: admin });
  }

  const preview = await sendImport('preview', false);
  check(
    'Preview import: 2 baru, 1 duplikat, 1 gagal',
    preview.status === 200 &&
      preview.data?.newCount === 2 &&
      preview.data?.duplicateCount === 1 &&
      preview.data?.invalidCount === 1,
    JSON.stringify(preview.data)
  );

  const commit = await sendImport('commit', true);
  check(
    'Commit import: 2 dibuat, 1 alamat diperbarui, 1 gagal',
    commit.data?.createdCount === 2 && commit.data?.updatedCount === 1 && commit.data?.failedCount === 1,
    JSON.stringify(commit.data)
  );
  const custAfterImport = await req(`/api/customers/${customerId}`, { cookies: admin });
  check(
    'Alamat master diperbarui oleh import (updateExisting=1)',
    custAfterImport.data?.customer?.address === 'Alamat Baru Import'
  );

  // ============ 17. EXPORT ============
  console.log('\n17. Export Excel');
  const expCust = await fetch(BASE + '/api/customers/export', { headers: { Cookie: `bb_session=${admin.t}` } });
  const expShip = await fetch(BASE + '/api/shipments/export', { headers: { Cookie: `bb_session=${admin.t}` } });
  const expRep = await fetch(BASE + '/api/reports/export', { headers: { Cookie: `bb_session=${admin.t}` } });
  const cBuf = await expCust.arrayBuffer();
  const sBuf = await expShip.arrayBuffer();
  const rBuf = await expRep.arrayBuffer();
  check('Export customer xlsx (admin)', expCust.status === 200 && cBuf.byteLength > 1000);
  check('Export pengiriman xlsx (admin)', expShip.status === 200 && sBuf.byteLength > 1000);
  check('Export laporan xlsx (admin)', expRep.status === 200 && rBuf.byteLength > 1000);
  const expAnon = await fetch(BASE + '/api/customers/export');
  check('Export customer ditolak tanpa login', expAnon.status === 401);

  // ============ 18. LAPORAN & PRINT ============
  console.log('\n18. Laporan');
  const month = today.getMonth() + 1;
  const yearN = today.getFullYear();
  const report = await req(`/api/reports?month=${month}&year=${yearN}&pageSize=100`, { cookies: admin });
  check(
    'Laporan bulanan berisi summary per ekspedisi',
    report.status === 200 &&
      typeof report.data?.summary?.total === 'number' &&
      typeof report.data?.summary?.tikiReguler === 'number' &&
      typeof report.data?.summary?.fadil === 'number'
  );
  check(
    'Total laporan >= 6 pengiriman uji hari ini',
    report.data?.summary?.total >= 6,
    `total=${report.data?.summary?.total}`
  );
  const printPage = await fetch(`${BASE}/shipments/${sh1Id}/print`, { headers: { Cookie: `bb_session=${admin.t}` } });
  check('Halaman cetak bukti pengiriman dapat diakses', printPage.status === 200);
  const printAnon = await fetch(`${BASE}/shipments/${sh1Id}/print`, { redirect: 'manual' });
  check('Halaman cetak ditolak tanpa login (redirect login)', printAnon.status === 307 || printAnon.status === 302);

  // ============ 19. PEMBATASAN EDIT/HAPUS USER ============
  console.log('\n19. Pembatasan User pada transaksi');
  const userEdit = await req(`/api/shipments/${sh1Id}`, {
    method: 'PUT',
    body: { shipmentDate: ymd, customerId, address: 'Diubah User', courier: 'TIKI', courierService: 'ONS', recipientName: 'X', items: ['X'] },
    cookies: user,
  });
  check('User tidak dapat mengedit pengiriman (403)', userEdit.status === 403);
  const userDelete = await req(`/api/shipments/${sh1Id}`, { method: 'DELETE', cookies: user });
  check('User tidak dapat menghapus pengiriman (403)', userDelete.status === 403);
  const userRename = await req(`/api/customers/${customerId}`, {
    method: 'PUT',
    body: { customerName: 'Nama Diubah User', address: newAddr },
    cookies: user,
  });
  check('User tidak dapat mengubah nama customer (403)', userRename.status === 403);
  const userAddr = await req(`/api/customers/${customerId}`, {
    method: 'PUT',
    body: { customerName: custAfterImport.data.customer.customerName, address: 'Alamat Diubah User Menu Customer' },
    cookies: user,
  });
  check('User dapat mengubah ALAMAT customer dari menu customer', userAddr.status === 200);

  // Admin edit pengiriman
  const adminEdit = await req(`/api/shipments/${sh1Id}`, {
    method: 'PUT',
    body: {
      shipmentDate: ymd,
      customerId,
      address: 'Alamat Diedit Admin',
      courier: 'TIKI',
      courierService: 'ONS',
      recipientName: 'Penerima Diedit',
      items: ['Sample Diedit 1', 'Sample Diedit 2', 'Sample Diedit 3'],
    },
    cookies: admin,
  });
  check(
    'Admin dapat mengedit pengiriman',
    adminEdit.status === 200 && adminEdit.data?.shipment?.items?.length === 3
  );

  // ============ 20. ACTIVITY LOG & MANAJEMEN USER ============
  console.log('\n20. Activity log & manajemen user');
  const logs2 = await req('/api/activity-logs?pageSize=100', { cookies: admin });
  const types = (logs2.data?.data || []).map((l) => l.activityType);
  for (const t of ['LOGIN', 'SHIPMENT_CREATE', 'SHIPMENT_UPDATE', 'CUSTOMER_CREATE', 'CUSTOMER_IMPORT', 'CUSTOMER_ADDRESS_MASTER']) {
    check(`Activity log: ${t} tercatat`, types.includes(t));
  }

  const newUser = await req('/api/users', {
    method: 'POST',
    body: { fullName: 'Test User Baru', username: `testuser${Date.now().toString().slice(-6)}`, password: 'test123', role: 'USER' },
    cookies: admin,
  });
  check('Admin membuat user baru', newUser.status === 201);
  const newUserId = newUser.data?.user?.id;
  const deactivate = await req(`/api/users/${newUserId}`, { method: 'PUT', body: { isActive: false }, cookies: admin });
  check('Admin menonaktifkan user', deactivate.status === 200 && deactivate.data?.user?.isActive === false);
  const deactivatedLogin = await req('/api/auth/login', {
    method: 'POST',
    body: { username: newUser.data.user.username, password: 'test123' },
  });
  check('User nonaktif tidak dapat login (403)', deactivatedLogin.status === 403);
  const resetPw = await req(`/api/users/${newUserId}`, { method: 'PUT', body: { password: 'newpass123' }, cookies: admin });
  check('Admin reset password user', resetPw.status === 200);
  const delUser = await req(`/api/users/${newUserId}`, { method: 'DELETE', cookies: admin });
  check('Admin menghapus user (tanpa riwayat)', delUser.status === 200);
  const delSelf = await req(`/api/users/${adminLogin.data.user.id}`, { method: 'DELETE', cookies: admin });
  check('Admin tidak dapat menghapus akun sendiri (400)', delSelf.status === 400);

  // Edit shipment oleh user pada detail - read-only tetap bisa melihat
  const userDetail = await req(`/api/shipments/${sh2Id}`, { cookies: user });
  check('User melihat detail seluruh pengiriman (read-only)', userDetail.status === 200);

  // ============ BACKUP & RESTORE ============
  console.log('\nBonus: Backup & Restore');
  const beforeName = `PT Sebelum Restore ${Date.now()}`;
  const beforeBackup = await req('/api/customers', { method: 'POST', body: { customerName: beforeName, address: '' }, cookies: admin });
  const bk = await req('/api/backup', { method: 'POST', cookies: admin });
  check('Backup dibuat', bk.status === 200);
  const list = await req('/api/backup', { cookies: admin });
  check('Daftar backup berisi file', list.data?.data?.length > 0);
  const afterName = `PT Setelah Restore ${Date.now()}`;
  const afterBackup = await req('/api/customers', { method: 'POST', body: { customerName: afterName, address: '' }, cookies: admin });
  const bkFile = list.data.data[0].name;
  const bkPath = path.default.join(process.cwd(), 'prisma', 'backups', bkFile);
  const bkBuf = fs.readFileSync(bkPath);
  const fd = new FormData();
  fd.append('file', new Blob([bkBuf]), bkFile);
  const restore = await req('/api/backup/restore', { method: 'POST', formData: fd, cookies: admin });
  check('Restore berhasil', restore.status === 200, JSON.stringify(restore.data));
  const searchAfter = await req(`/api/customers?mode=lookup&search=${encodeURIComponent(afterName)}`, { cookies: admin });
  check(
    'Data setelah backup hilang setelah restore',
    searchAfter.data?.data?.length === 0
  );
  const searchBefore = await req(`/api/customers?mode=lookup&search=${encodeURIComponent(beforeName)}`, { cookies: admin });
  check('Data sebelum backup kembali setelah restore', searchBefore.data?.data?.length > 0);

  // ============ LOGOUT ============
  const lo = await req('/api/auth/logout', { method: 'POST', cookies: admin });
  check('Logout berhasil', lo.status === 200);
  const meAfter = await req('/api/auth/me', { cookies: admin });
  check('Sesi berakhir setelah logout (401)', meAfter.status === 401);

  console.log('\n========================================');
  console.log(`HASIL: ${pass} PASS, ${fail} FAIL`);
  if (failures.length) {
    console.log('Gagal:');
    failures.forEach((f) => console.log(' - ' + f));
    process.exit(1);
  }
}

main().catch((e) => {
  console.error('Test error:', e);
  process.exit(1);
});
