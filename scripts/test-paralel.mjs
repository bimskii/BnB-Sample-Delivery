/* Uji akses simultan: 2 user x 4 pengiriman paralel */
const BASE = 'http://localhost:3000';

async function login(username, password) {
  const res = await fetch(BASE + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const m = res.headers.get('set-cookie').match(/bb_session=([^;]+)/);
  return m[1];
}

async function req(token, path, { method = 'GET', body } = {}) {
  const headers = { Cookie: `bb_session=${token}` };
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, data };
}

async function main() {
  const admin = await login('admin', 'admin123');
  const budi = await login('budi', 'user123');

  const custs = (await req(admin, '/api/customers?mode=lookup')).data.data;
  const custId = custs[0].id;
  const today = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const ymd = `${today.getFullYear()}-${p(today.getMonth() + 1)}-${p(today.getDate())}`;

  const jobs = [];
  for (let i = 0; i < 4; i++) {
    jobs.push(req(admin, '/api/shipments', { method: 'POST', body: {
      shipmentDate: ymd, customerId: custId, address: 'Uji Paralel A',
      courier: 'TIKI', courierService: 'REGULER', recipientName: `Paralel A${i}`,
      items: [`Item A${i}`], addressUpdateMode: 'transaction',
    }}));
    jobs.push(req(budi, '/api/shipments', { method: 'POST', body: {
      shipmentDate: ymd, customerId: custId, address: 'Uji Paralel B',
      courier: 'FADIL', fadilResiNumber: `FDL-P${i}`, recipientName: `Paralel B${i}`,
      items: [`Item B${i}`], addressUpdateMode: 'transaction',
    }}));
  }

  const results = await Promise.all(jobs);
  const numbers = results.map((r) => r.data?.shipment?.transactionNumber);
  const allOk = results.every((r) => r.status === 201);
  const allUnique = new Set(numbers).size === numbers.length;

  console.log(`Berhasil: ${results.filter((r) => r.status === 201).length}/8 pengiriman paralel`);
  console.log('Nomor transaksi:', numbers.join(', '));
  console.log(`Semua sukses: ${allOk} | Semua nomor unik: ${allUnique}`);
  process.exit(allOk && allUnique ? 0 : 1);
}

main();
