'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Package,
  CalendarDays,
  CalendarRange,
  Truck,
  Users,
  UserCheck,
  Clock,
} from 'lucide-react';
import { api } from '@/lib/client';
import { formatDate } from '@/lib/format';
import { Card, PageHeader, Spinner, StatCard } from '@/components/ui';
import BarChart from '@/components/bar-chart';
import { courierLabel } from '@/lib/utils';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [chartMode, setChartMode] = useState('daily');

  const load = useCallback((silent = false) => {
    api('/api/dashboard')
      .then((r) => {
        setData(r);
        setError('');
      })
      .catch((e) => {
        if (!silent) setError(e.message);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Refresh otomatis setiap 15 detik & saat tab kembali aktif (senyap)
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

  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">{error}</p>;
  if (!data) return <Spinner />;

  const isAdmin = data.role === 'ADMIN';

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description={isAdmin ? 'Ringkasan seluruh aktivitas pengiriman sampel.' : 'Ringkasan aktivitas pengiriman Anda.'}
      />

      {/* Kartu statistik */}
      {isAdmin ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          <StatCard icon={Package} label="Total Pengiriman" value={data.stats.total} />
          <StatCard icon={CalendarDays} label="Hari Ini" value={data.stats.today} tone="blue" />
          <StatCard icon={CalendarRange} label="Bulan Ini" value={data.stats.month} tone="green" />
          <StatCard icon={Truck} label="TIKI" value={data.stats.tiki} />
          <StatCard icon={Truck} label="Artasindo" value={data.stats.fadil} tone="purple" />
          <StatCard icon={Users} label="Total Customer" value={data.stats.customers} tone="blue" />
          <StatCard icon={UserCheck} label="User Aktif" value={data.stats.activeUsers} tone="green" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard icon={Package} label="Pengiriman Saya" value={data.stats.mine} />
          <StatCard icon={Package} label="Total Pengiriman" value={data.stats.total} tone="blue" />
          <StatCard icon={CalendarDays} label="Hari Ini" value={data.stats.today} tone="green" />
          <StatCard icon={CalendarRange} label="Bulan Ini" value={data.stats.month} tone="purple" />
          <StatCard icon={Users} label="Total Customer" value={data.stats.customers} />
        </div>
      )}

      {/* Grafik (khusus Admin) */}
      {isAdmin && (
        <Card className="mt-5 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-gray-800">Grafik Pengiriman</h2>
            <div className="flex rounded-lg border border-gray-200 p-0.5 text-xs">
              <button
                onClick={() => setChartMode('daily')}
                className={`rounded-md px-3 py-1 font-medium ${chartMode === 'daily' ? 'bg-primary-500 text-white' : 'text-gray-600'}`}
              >
                Harian (14 hari)
              </button>
              <button
                onClick={() => setChartMode('monthly')}
                className={`rounded-md px-3 py-1 font-medium ${chartMode === 'monthly' ? 'bg-primary-500 text-white' : 'text-gray-600'}`}
              >
                Bulanan (12 bulan)
              </button>
            </div>
          </div>
          <BarChart data={chartMode === 'daily' ? data.daily : data.monthly} />
        </Card>
      )}

      {/* Tabel terbaru */}
      <Card className="mt-5">
        <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
          <Clock size={16} className="text-gray-400" />
          <h2 className="font-semibold text-gray-800">{isAdmin ? 'Pengiriman Terbaru' : 'Riwayat Pengiriman Saya'}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="px-5 py-3 font-medium">Nomor Transaksi</th>
                <th className="px-5 py-3 font-medium">Tanggal</th>
                {isAdmin && <th className="px-5 py-3 font-medium">Pengirim</th>}
                <th className="px-5 py-3 font-medium">Customer</th>
                <th className="px-5 py-3 font-medium">Ekspedisi</th>
                <th className="px-5 py-3 font-medium">Penerima</th>
              </tr>
            </thead>
            <tbody>
              {data.recent.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="px-5 py-8 text-center text-sm text-gray-400">
                    Belum ada pengiriman.
                  </td>
                </tr>
              )}
              {data.recent.map((r) => (
                <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <Link href={`/shipments/${r.id}`} className="font-mono text-xs font-semibold text-primary-600 hover:underline">
                      {r.transactionNumber}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-gray-600">{formatDate(r.shipmentDate)}</td>
                  {isAdmin && <td className="px-5 py-3 text-gray-600">{r.user.fullName}</td>}
                  <td className="px-5 py-3 font-medium text-gray-700">{r.customerNameSnapshot}</td>
                  <td className="px-5 py-3">
                    <span className="rounded-full bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700">
                      {courierLabel(r.courier, r.courierService)}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-600">{r.recipientName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
