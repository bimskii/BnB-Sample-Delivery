// Pure helper functions shared by server code.

export function pad(n, w = 4) {
  return String(n).padStart(w, '0');
}

// "  PT   ABC  " -> "PT ABC"
export function collapseWs(s) {
  return String(s ?? '').replace(/\s+/g, ' ').trim();
}

// "PT ABC" -> "pt abc" (untuk cek duplikat tanpa membedakan huruf besar/kecil)
export function normalizeName(s) {
  return collapseWs(s).toLowerCase();
}

// Tanggal hari ini dalam zona waktu lokal, format YYYY-MM-DD
export function todayYMD() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1, 2)}-${pad(d.getDate(), 2)}`;
}

// "2026-12-10" -> Date (UTC midnight) agar konsisten disimpan di SQLite
export function ymdToDate(ymd) {
  return new Date(`${ymd}T00:00:00.000Z`);
}

export function isValidYMD(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
  return !isNaN(ymdToDate(s).getTime());
}

// "2026-12-10" -> "BNBSPL/20261210/0007"
export function formatTransactionNumber(ymd, seq) {
  return `BNBSPL/${String(ymd).replace(/-/g, '')}/${pad(seq)}`;
}

export function addDaysYMD(ymd, days) {
  const d = ymdToDate(ymd);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Label ekspedisi gabungan: "TIKI Reguler" | "TIKI ONS" | "Artasindo"
// (kode internal kurir tetap 'FADIL' agar data lama tetap kompatibel; tampilan memakai nama baru)
export function courierLabel(courier, service) {
  if (courier === 'TIKI') return service === 'ONS' ? 'TIKI ONS' : 'TIKI Reguler';
  if (courier === 'FADIL') return 'Artasindo';
  return courier || '-';
}

// Opsi jenis barang yang bisa dipilih pada input pengiriman
export const ITEM_TYPES = [
  { value: 'ZIPPER', label: 'Zipper' },
  { value: 'BENANG', label: 'Benang' },
  { value: 'LAINNYA', label: 'Lainnya' },
];

// Label jenis barang gabungan: "Zipper" | "Benang" | teks jenis sendiri (LAINNYA)
export function itemTypeLabel(itemType, itemTypeOther) {
  if (itemType === 'ZIPPER') return 'Zipper';
  if (itemType === 'BENANG') return 'Benang';
  if (itemType === 'LAINNYA') return collapseWs(itemTypeOther) || 'Lainnya';
  return '-';
}

// Validasi nomor telepon (opsional): angka, +, -, titik, kurung, spasi, / , & ; 3-100 karakter
// (diperlonggar agar format seperti "022-6047131 / 92006241" atau banyak nomor sekaligus tetap lolos)
export function isValidPhone(s) {
  return /^[0-9+()\-.\s/,&]{3,100}$/.test(String(s || ''));
}
