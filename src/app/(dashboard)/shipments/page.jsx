'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, FileSpreadsheet, Trash2, Pencil, Eye } from 'lucide-react';
import { api } from '@/lib/client';
import { formatDate, formatDateTime } from '@/lib/format';
import { useDebounced } from '@/lib/use-debounce';
import { courierLabel, itemTypeLabel } from '@/lib/utils';
import { Button, Card, Input, PageHeader, Select, Spinner, Badge } from '@/components/ui';
import Pagination from '@/components/pagination';
import { useToast, useConfirm } from '@/components/providers';
import { useUser } from '@/components/shell';

export default function ShipmentsPage() {
  const user = useUser();
  const toast = useToast();
  const confirm = useConfirm();
  const isAdmin = user?.role === 'ADMIN';

  const [search, setSearch] = useState('');
  const searchDebounced = useDebounced(search);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [userId, setUserId] = useState('');
  const [courier, setCourier] = useState('');
  const [courierService, setCourierService] = useState('');
  const [itemType, setItemType] = useState('');
  const [page, setPage] = useState(1);

  const [senders, setSenders] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/api/users/options')
      .then((r) => setSenders(r.data))
      .catch(() => {});
  }, []);

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: '10' });
    if (searchDebounced) params.set('search', searchDebounced);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    if (userId) params.set('userId', userId);
    if (courier) params.set('courier', courier);
    if (courier && courierService) params.set('courierService', courierService);
    if (itemType) params.set('itemType', itemType);
    api(`/api/shipments?${params}`)
      .then(setData)
      .catch((e) => {
        if (!silent) toast.error(e.message);
      })
      .finally(() => setLoading(false));
  }, [page, searchDebounced, dateFrom, dateTo, userId, courier, courierService, itemType]);

  useEffect(() => {
    load();
  }, [load]);

  // Refresh otomatis setiap 15 detik & saat tab kembali aktif (senyap, tanpa toast)
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  }, [load]);
  useEffect(() => {
    const interval = setInterval(() => loadRef.current(true), 15000);
    const onFocus = () => loadRef.current(true);
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  function resetFilters() {
    setSearch('');
    setDateFrom('');
    setDateTo('');
    setUserId('');
    setCourier('');
    setCourierService('');
    setItemType('');
    setPage(1);
  }

  function exportUrl() {
    const params = new URLSearchParams();
    if (searchDebounced) params.set('search', searchDebounced);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    if (userId) params.set('userId', userId);
    if (courier) params.set('courier', courier);
    if (courier && courierService) params.set('courierService', courierService);
    if (itemType) params.set('itemType', itemType);
    return `/api/shipments/export?${params}`;
  }

  async function handleDelete(r) {
    const ok = await confirm({
      title: 'Hapus Pengiriman',
      message: `Yakin ingin menghapus pengiriman ${r.transactionNumber}? Tindakan ini tidak dapat dibatalkan.`,
      confirmText: 'Ya, Hapus',
      danger: true,
      action: async () => {
        try {
          await api(`/api/shipments/${r.id}`, { method: 'DELETE' });
          toast.success(`Pengiriman ${r.transactionNumber} dihapus.`);
          load();
        } catch (e) {
          toast.error(e.message);
          throw e;
        }
      },
    });
  }

  const rows = data?.data || [];

  return (
    <div>
      <PageHeader
        title="Data Pengiriman"
        description="Seluruh transaksi pengiriman sampel."
        actions={
          <>
            <Link href="/shipments/new">
              <Button>
                <Plus size={15} /> Input Pengiriman
              </Button>
            </Link>
            {isAdmin && (
              <>
                <a href={exportUrl()}>
                  <Button variant="secondary">
                    <FileSpreadsheet size={15} /> Export Excel
                  </Button>
                </a>
              </>
            )}
          </>
        }
      />

      {/* Header cetak */}
      <style>{`
        @media print {
          @page { size: A4; margin: 15mm; }
        }
      `}</style>
      <div className="hidden print:mb-4 print:block">
        <h1 className="text-center text-lg font-bold">B&B SAMPLE DELIVERY</h1>
        <p className="text-center text-sm">Data Pengiriman Sampel</p>
      </div>

      {/* Filter */}
      <Card className="mb-4 p-4 no-print">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          <div className="lg:col-span-2">
            <Input placeholder="Cari nomor transaksi / customer / penerima..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} title="Dari tanggal" />
          <Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} title="Sampai tanggal" />
          <Select value={userId} onChange={(e) => { setUserId(e.target.value); setPage(1); }}>
            <option value="">Semua Pengirim</option>
            {senders.map((s) => (
              <option key={s.id} value={s.id}>{s.fullName}</option>
            ))}
          </Select>
          <div className="flex gap-2">
            <Select value={courier} onChange={(e) => { setCourier(e.target.value); setCourierService(''); setPage(1); }}>
              <option value="">Semua Ekspedisi</option>
              <option value="TIKI">TIKI</option>
              <option value="FADIL">Artasindo</option>
            </Select>
            {courier === 'TIKI' && (
              <Select value={courierService} onChange={(e) => { setCourierService(e.target.value); setPage(1); }}>
                <option value="">Semua Layanan</option>
                <option value="REGULER">Reguler</option>
                <option value="ONS">ONS</option>
              </Select>
            )}
          </div>
          <Select value={itemType} onChange={(e) => { setItemType(e.target.value); setPage(1); }}>
            <option value="">Semua Jenis Barang</option>
            <option value="ZIPPER">Zipper</option>
            <option value="BENANG">Benang</option>
            <option value="LAINNYA">Lainnya</option>
          </Select>
        </div>
      </Card>

      {/* Tabel */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="px-4 py-3 font-medium">No</th>
                <th className="px-4 py-3 font-medium">Nomor Transaksi</th>
                <th className="px-4 py-3 font-medium">Tanggal</th>
                <th className="px-4 py-3 font-medium">Pengirim</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Alamat Tujuan</th>
                <th className="px-4 py-3 font-medium">Ekspedisi</th>
                <th className="px-4 py-3 font-medium">Nama Penerima</th>
                <th className="px-4 py-3 font-medium">Jenis Barang</th>
                <th className="px-4 py-3 font-medium">Barang Sampel</th>
                <th className="px-4 py-3 font-medium">No. Resi</th>
                <th className="px-4 py-3 text-center font-medium no-print">Opsi</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-sm text-gray-400">Memuat data...</td>
                </tr>
              )}
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-sm text-gray-400">Tidak ada data pengiriman.</td>
                </tr>
              )}
              {!loading &&
                rows.map((r, i) => (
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
                    <td className="max-w-[220px] px-4 py-3 text-xs text-gray-500">
                      <span className="line-clamp-2">{r.addressSnapshot}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge color={r.courier === 'FADIL' ? 'purple' : 'orange'}>{courierLabel(r.courier, r.courierService)}</Badge>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{r.recipientName}</td>
                    <td className="px-4 py-3">
                      <Badge color={r.itemType === 'BENANG' ? 'blue' : 'green'}>{itemTypeLabel(r.itemType, r.itemTypeOther)}</Badge>
                    </td>
                    <td className="max-w-[200px] px-4 py-3 text-xs text-gray-500">
                      <span className="line-clamp-2">{r.items.map((it) => it.itemName).join('; ')}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">{r.fadilResiNumber || '-'}</td>
                    <td className="px-4 py-3 no-print">
                      <div className="flex justify-center gap-1">
                        <Link href={`/shipments/${r.id}`} title="Detail">
                          <Button variant="ghost" size="xs"><Eye size={14} /></Button>
                        </Link>
                        {isAdmin && (
                          <>
                            <Link href={`/shipments/${r.id}/edit`} title="Edit">
                              <Button variant="ghost" size="xs"><Pencil size={14} /></Button>
                            </Link>
                            <Button variant="ghost" size="xs" className="text-red-500 hover:bg-red-50" title="Hapus" onClick={() => handleDelete(r)}>
                              <Trash2 size={14} />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} pageSize={data.pageSize} onChange={setPage} />}
      </Card>
    </div>
  );
}
