'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BarChart3, Printer, FileSpreadsheet, Package, Truck, Zap, Building2, X } from 'lucide-react';
import { api } from '@/lib/client';
import { formatDate } from '@/lib/format';
import { courierLabel } from '@/lib/utils';
import { Button, Card, Input, PageHeader, Select, Spinner, Label } from '@/components/ui';
import SearchableSelect from '@/components/searchable-select';
import Pagination from '@/components/pagination';
import { useToast } from '@/components/providers';
import { useUser } from '@/components/shell';

const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export default function ReportsPage() {
  const user = useUser();
  const toast = useToast();

  const [periodMode, setPeriodMode] = useState('range'); // range | month | year
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [userId, setUserId] = useState('');
  const [courier, setCourier] = useState('');
  const [courierService, setCourierService] = useState('');
  const [senders, setSenders] = useState([]);
  const [customerOpt, setCustomerOpt] = useState(null);
  const [applied, setApplied] = useState(null); // filter yang sedang aktif (objek params)

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    api('/api/users/options').then((r) => setSenders(r.data)).catch(() => {});
  }, []);

  function buildParams() {
    const params = new URLSearchParams();
    if (periodMode === 'range') {
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
    } else if (periodMode === 'month') {
      params.set('month', month || String(new Date().getMonth() + 1));
      params.set('year', year);
    } else {
      params.set('year', year);
    }
    if (userId) params.set('userId', userId);
    if (customerOpt) params.set('customerId', customerOpt.id);
    if (courier) params.set('courier', courier);
    if (courier === 'TIKI' && courierService) params.set('courierService', courierService);
    return params;
  }

  function showReport() {
    const params = buildParams();
    setApplied(params);
    setLoading(true);
    api(`/api/reports?${params}&page=1&pageSize=15`)
      .then((r) => { setData(r); setPage(1); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }

  const [page, setPage] = useState(1);
  useEffect(() => {
    if (!applied) return;
    setLoading(true);
    api(`/api/reports?${applied}&page=${page}&pageSize=15`)
      .then(setData)
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [page, applied]);

  const customerFetcher = async (term) => {
    const r = await api(`/api/customers?mode=lookup&search=${encodeURIComponent(term || '')}`);
    return r.data.map((c) => ({ id: c.id, label: c.customerName, sub: c.address || '' }));
  };

  if (!isAdmin) {
    return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">Akses ditolak. Menu laporan khusus Admin.</p>;
  }

  const summary = data?.summary || {};

  return (
    <div>
      <PageHeader
        title="Laporan Pengiriman"
        description="Analisis dan laporan seluruh pengiriman sampel."
        actions={
          data && (
            <>
              <a href={`/api/reports/export?${applied}`}>
                <Button variant="secondary"><FileSpreadsheet size={15} /> Export Excel</Button>
              </a>
              <Button onClick={() => window.print()}><Printer size={15} /> Cetak Laporan</Button>
            </>
          )
        }
      />

      {/* Header laporan saat cetak */}
      <style>{`
        @media print {
          @page { size: A4; margin: 15mm; }
        }
      `}</style>
      <div className="hidden print:mb-4 print:block">
        <h1 className="text-center text-lg font-bold">B&B SAMPLE DELIVERY</h1>
        <p className="text-center text-sm font-semibold">LAPORAN PENGIRIMAN SAMPEL</p>
        {data && <p className="text-center text-xs">Periode: {formatDate(data.filters.from)} s/d {formatDate(data.filters.to)}</p>}
      </div>

      {/* Filter */}
      <Card className="mb-4 p-4 no-print">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label>Filter Periode</Label>
            <Select value={periodMode} onChange={(e) => setPeriodMode(e.target.value)}>
              <option value="range">Rentang Tanggal</option>
              <option value="month">Bulanan</option>
              <option value="year">Tahunan</option>
            </Select>
          </div>
          {periodMode === 'range' && (
            <>
              <div>
                <Label>Dari Tanggal</Label>
                <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>
              <div>
                <Label>Sampai Tanggal</Label>
                <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>
            </>
          )}
          {periodMode === 'month' && (
            <>
              <div>
                <Label>Bulan</Label>
                <Select value={month} onChange={(e) => setMonth(e.target.value)}>
                  <option value="">-- Pilih Bulan --</option>
                  {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </Select>
              </div>
              <div>
                <Label>Tahun</Label>
                <Input type="number" min="2000" max="2100" value={year} onChange={(e) => setYear(e.target.value)} />
              </div>
            </>
          )}
          {periodMode === 'year' && (
            <div>
              <Label>Tahun</Label>
              <Input type="number" min="2000" max="2100" value={year} onChange={(e) => setYear(e.target.value)} />
            </div>
          )}
          <div>
            <Label>Nama Pengirim</Label>
            <Select value={userId} onChange={(e) => setUserId(e.target.value)}>
              <option value="">Semua Pengirim</option>
              {senders.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
            </Select>
          </div>
          <div>
            <Label>Ekspedisi</Label>
            <div className="flex gap-2">
              <Select value={courier} onChange={(e) => { setCourier(e.target.value); setCourierService(''); }}>
                <option value="">Semua</option>
                <option value="TIKI">TIKI</option>
                <option value="FADIL">Artasindo</option>
              </Select>
              {courier === 'TIKI' && (
                <Select value={courierService} onChange={(e) => setCourierService(e.target.value)}>
                  <option value="">Semua Layanan</option>
                  <option value="REGULER">Reguler</option>
                  <option value="ONS">ONS</option>
                </Select>
              )}
            </div>
          </div>
          <div>
            <Label>Nama Customer</Label>
            <SearchableSelect
              value={customerOpt}
              onSelect={(opt) => setCustomerOpt(opt)}
              fetcher={customerFetcher}
              placeholder="Semua Customer..."
              createLabel=""
              emptyText="Ketik nama customer untuk mencari..."
            />
          </div>
          <div className="flex items-end">
            <Button onClick={showReport} className="w-full">
              <BarChart3 size={15} /> Tampilkan Laporan
            </Button>
          </div>
        </div>
        {customerOpt && (
          <div className="mt-3 flex items-center gap-2 text-sm">
            <span className="text-gray-500">Filter customer aktif:</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-primary-700">
              <Building2 size={13} /> {customerOpt.label}
              <button onClick={() => setCustomerOpt(null)}><X size={13} /></button>
            </span>
          </div>
        )}
      </Card>

      {!data && !loading && (
        <Card className="p-10 text-center text-sm text-gray-400">
          Atur filter laporan lalu klik <b>Tampilkan Laporan</b>.
        </Card>
      )}
      {loading && <Spinner label="Menghitung laporan..." />}

      {data && !loading && (
        <>
          {/* Ringkasan */}
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card className="p-4 text-center">
              <p className="text-xs font-medium text-gray-500">Total Pengiriman</p>
              <p className="text-2xl font-bold text-gray-800">{summary.total}</p>
            </Card>
            <Card className="p-4 text-center">
              <p className="text-xs font-medium text-gray-500">TIKI Reguler</p>
              <p className="text-2xl font-bold text-primary-600">{summary.tikiReguler}</p>
            </Card>
            <Card className="p-4 text-center">
              <p className="text-xs font-medium text-gray-500">TIKI ONS</p>
              <p className="text-2xl font-bold text-primary-600">{summary.tikiOns}</p>
            </Card>
            <Card className="p-4 text-center">
              <p className="text-xs font-medium text-gray-500">Artasindo</p>
              <p className="text-2xl font-bold text-purple-600">{summary.fadil}</p>
            </Card>
          </div>

          {/* Detail */}
          <Card>
            <div className="border-b border-gray-100 px-5 py-4">
              <h2 className="font-semibold text-gray-800">
                Detail Pengiriman ({data.total})
              </h2>
              <p className="text-xs text-gray-400">
                Periode: {formatDate(data.filters.from)} s/d {formatDate(data.filters.to)}
                {data.filters.courier ? ` • Ekspedisi: ${courierLabel(data.filters.courier, data.filters.courierService)}` : ''}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                    <th className="px-4 py-3 font-medium">No</th>
                    <th className="px-4 py-3 font-medium">Nomor Transaksi</th>
                    <th className="px-4 py-3 font-medium">Tanggal</th>
                    <th className="px-4 py-3 font-medium">Pengirim</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Ekspedisi</th>
                    <th className="px-4 py-3 font-medium">Penerima</th>
                    <th className="px-4 py-3 font-medium">Barang Sampel</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.length === 0 && (
                    <tr><td colSpan={8} className="px-5 py-8 text-center text-sm text-gray-400">Tidak ada data pada filter ini.</td></tr>
                  )}
                  {data.data.map((r, i) => (
                    <tr key={r.id} className="border-b border-gray-50 align-top hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-400">{(data.page - 1) * data.pageSize + i + 1}</td>
                      <td className="px-4 py-3">
                        <Link href={`/shipments/${r.id}`} className="font-mono text-xs font-semibold text-primary-600 hover:underline">
                          {r.transactionNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-600">{formatDate(r.shipmentDate)}</td>
                      <td className="px-4 py-3 text-gray-600">{r.user.fullName}</td>
                      <td className="px-4 py-3 font-medium text-gray-700">{r.customerNameSnapshot}</td>
                      <td className="px-4 py-3">{courierLabel(r.courier, r.courierService)}</td>
                      <td className="px-4 py-3 text-gray-600">{r.recipientName}</td>
                      <td className="max-w-[220px] px-4 py-3 text-xs text-gray-500">
                        <span className="line-clamp-2">{r.items.map((it) => it.itemName).join('; ')}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} pageSize={data.pageSize} onChange={setPage} />
          </Card>
        </>
      )}
    </div>
  );
}
