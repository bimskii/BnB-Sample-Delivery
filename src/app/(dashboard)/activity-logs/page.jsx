'use client';

import { useCallback, useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { api } from '@/lib/client';
import { formatDateTime } from '@/lib/format';
import { useDebounced as useDebouncedSearch } from '@/lib/use-debounce';
import { ACTIVITY_TYPE_LABELS } from '@/lib/activity-labels';
import { Button, Card, Input, PageHeader, Select, Spinner, Badge, EmptyState } from '@/components/ui';
import Pagination from '@/components/pagination';
import { useToast } from '@/components/providers';
import { useUser } from '@/components/shell';

const badgeColor = (type) => {
  if (type.includes('DELETE') || type.includes('FAILED') || type.includes('ARCHIVE')) return 'red';
  if (type.includes('CREATE') || type.includes('RESTORE')) return 'green';
  if (type.includes('UPDATE') || type.includes('ADDRESS')) return 'orange';
  if (type.includes('LOGIN') || type.includes('LOGOUT')) return 'blue';
  return 'gray';
};

export default function ActivityLogsPage() {
  const user = useUser();
  const toast = useToast();

  const [type, setType] = useState('');
  const [userId, setUserId] = useState('');
  const [search, setSearch] = useState('');
  const searchDebounced = useDebouncedSearch(search);
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: '20' });
    if (type) params.set('type', type);
    if (userId) params.set('userId', userId);
    if (searchDebounced) params.set('search', searchDebounced);
    api(`/api/activity-logs?${params}`)
      .then(setData)
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [page, type, userId, searchDebounced]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api('/api/users/options')
      .then((r) => setUsers(r.data))
      .catch(() => {});
  }, []);

  if (user?.role !== 'ADMIN') {
    return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">Akses ditolak. Activity Log khusus Admin.</p>;
  }

  const rows = data?.data || [];
  const typeOptions = Object.entries(ACTIVITY_TYPE_LABELS);

  return (
    <div>
      <PageHeader title="Activity Log" description="Catatan seluruh aktivitas penting pengguna aplikasi." />

      <Card className="mb-4 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              className="pl-9"
              placeholder="Cari deskripsi aktivitas..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <Select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
            <option value="">Semua Jenis Aktivitas</option>
            {typeOptions.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
          <Select value={userId} onChange={(e) => { setUserId(e.target.value); setPage(1); }}>
            <option value="">Semua User</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.fullName}</option>
            ))}
          </Select>
        </div>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="px-4 py-3 font-medium">Waktu</th>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Jenis</th>
                <th className="px-4 py-3 font-medium">Deskripsi</th>
                <th className="px-4 py-3 font-medium">Nilai Sebelum</th>
                <th className="px-4 py-3 font-medium">Nilai Sesudah</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="py-10 text-center text-sm text-gray-400">Memuat data...</td></tr>}
              {!loading && rows.length === 0 && (
                <tr><td colSpan={6}><EmptyState title="Tidak ada aktivitas" /></td></tr>
              )}
              {!loading &&
                rows.map((log) => (
                  <tr key={log.id} className="border-b border-gray-50 align-top hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-500">{formatDateTime(log.createdAt)}</td>
                    <td className="px-4 py-3">
                      {log.user ? (
                        <>
                          <p className="font-medium text-gray-700">{log.user.fullName}</p>
                          <p className="text-xs text-gray-400">@{log.user.username}</p>
                        </>
                      ) : (
                        <span className="text-xs italic text-gray-400">Sistem / Anonim</span>
                      )}
                    </td>
                    <td className="px-4 py-3"><Badge color={badgeColor(log.activityType)}>{ACTIVITY_TYPE_LABELS[log.activityType] || log.activityType}</Badge></td>
                    <td className="max-w-[280px] px-4 py-3 text-gray-700">{log.description}</td>
                    <td className="max-w-[220px] px-4 py-3">
                      <pre className="max-h-24 overflow-y-auto whitespace-pre-wrap break-all rounded bg-red-50/50 p-2 text-[11px] text-gray-600">{log.oldValue || '-'}</pre>
                    </td>
                    <td className="max-w-[220px] px-4 py-3">
                      <pre className="max-h-24 overflow-y-auto whitespace-pre-wrap break-all rounded bg-green-50/50 p-2 text-[11px] text-gray-600">{log.newValue || '-'}</pre>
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
