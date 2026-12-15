// Helper formatting murni (aman untuk server & client).

// ISO "2026-12-10T00:00:00.000Z" atau "2026-12-10" -> "10/12/2026"
// Menggunakan bagian string (bukan Date lokal) agar tanggal pengiriman tidak bergeser.
export function formatDate(value) {
  if (!value) return '-';
  const ymd = String(value).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return '-';
  const [y, m, d] = ymd.split('-');
  return `${d}/${m}/${y}`;
}

// ISO timestamp -> "10/12/2026 14:35" (waktu lokal)
export function formatDateTime(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '-';
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function todayYMD() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDaysYMD(ymd, days) {
  const d = new Date(`${ymd}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function monthLabel(ym) {
  // ym = "2026-12"
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const m = parseInt(String(ym).slice(5, 7), 10);
  const y = String(ym).slice(2, 4);
  return `${names[m - 1] ?? ''} ${y}`;
}
