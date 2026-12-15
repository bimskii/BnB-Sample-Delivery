// Menyelesaikan rentang tanggal laporan dari kombinasi filter (dipakai API laporan & export).
import { collapseWs, isValidYMD, ymdToDate, addDaysYMD, todayYMD } from './utils';

export function resolveReportRange(sp) {
  const month = parseInt(sp.get('month') || '', 10);
  const year = parseInt(sp.get('year') || '', 10);
  let from = collapseWs(sp.get('dateFrom'));
  let to = collapseWs(sp.get('dateTo'));

  if (month >= 1 && month <= 12 && year >= 2000) {
    from = `${year}-${String(month).padStart(2, '0')}-01`;
    const next = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, '0')}-01`;
    to = addDaysYMD(next, -1);
  } else if (year >= 2000) {
    from = `${year}-01-01`;
    to = `${year}-12-31`;
  } else {
    // default: bulan berjalan s/d hari ini
    if (!isValidYMD(from)) from = `${todayYMD().slice(0, 7)}-01`;
    if (!isValidYMD(to)) to = todayYMD();
    if (from > to) [from, to] = [to, from];
  }
  return { from, to, month: month >= 1 && month <= 12 ? month : null, year: year >= 2000 ? year : null };
}

// Tidak dipakai langsung, hanya agar ymdToDate/addDaysYMD terpakai konsisten.
export { ymdToDate, addDaysYMD };
