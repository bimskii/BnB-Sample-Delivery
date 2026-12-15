'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Plus, Search, Pencil, Trash2, History, FileSpreadsheet, Download,
  Upload, RotateCcw, Archive, FileUp, X,
} from 'lucide-react';
import { api } from '@/lib/client';
import { formatDateTime } from '@/lib/format';
import { useDebounced as useDebouncedLocal } from '@/lib/use-debounce';
import { Button, Card, Input, PageHeader, Spinner, Badge, EmptyState } from '@/components/ui';
import Pagination from '@/components/pagination';
import CustomerFormModal from '@/components/customer-form-modal';
import ImportModal from '@/components/import-modal';
import { useToast, useConfirm } from '@/components/providers';
import { useUser } from '@/components/shell';

const ACTION_LABELS = {
  CREATE: 'Customer dibuat',
  UPDATE_NAME: 'Nama diubah',
  UPDATE_ADDRESS: 'Alamat diubah',
  UPDATE_PHONE: 'No. Telepon diubah',
  UPDATE_NAME_ADDRESS: 'Nama & alamat diubah',
  UPDATE_NAME_PHONE: 'Nama & no. telepon diubah',
  UPDATE_ADDRESS_PHONE: 'Alamat & no. telepon diubah',
  UPDATE_NAME_ADDRESS_PHONE: 'Nama, alamat & no. telepon diubah',
  ARCHIVE: 'Diarsipkan',
  IMPORT: 'Import',
};

export default function CustomersPage() {
  const user = useUser();
  const toast = useToast();
  const confirm = useConfirm();
  const isAdmin = user?.role === 'ADMIN';

  const [search, setSearch] = useState('');
  const searchDebounced = useDebouncedLocal(search);
  const [page, setPage] = useState(1);
  const [archived, setArchived] = useState(false);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [formModal, setFormModal] = useState(null); // {mode, customer}
  const [importModal, setImportModal] = useState(false);
  const [historyData, setHistoryData] = useState(null); // {customer, logs}

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: '10', mode: 'full' });
    if (searchDebounced) params.set('search', searchDebounced);
    if (archived && isAdmin) params.set('archived', '1');
    api(`/api/customers?${params}`)
      .then(setData)
      .catch((e) => {
        if (!silent) toast.error(e.message);
      })
      .finally(() => setLoading(false));
  }, [page, searchDebounced, archived, isAdmin]);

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

  async function handleDelete(c) {
    await confirm({
      title: archived ? 'Hapus Permanen' : 'Hapus Customer (Arsip)',
      message: archived
        ? `Customer "${c.customerName}" saat ini dalam arsip. Jika memiliki riwayat pengiriman, penghapusan permanen akan ditolak. Lanjutkan?`
        : `Customer "${c.customerName}" akan diarsipkan (soft delete) agar riwayat pengiriman tetap tersimpan. Lanjutkan?`,
      confirmText: archived ? 'Hapus Permanen' : 'Ya, Arsipkan',
      danger: true,
      action: async () => {
        try {
          await api(`/api/customers/${c.id}`, { method: 'DELETE' });
          toast.success(archived ? 'Customer dihapus permanen.' : 'Customer diarsipkan.');
          load();
        } catch (e) {
          toast.error(e.message);
          throw e;
        }
      },
    });
  }

  async function handleRestore(c) {
    try {
      await api(`/api/customers/${c.id}`, { method: 'PUT', body: { action: 'restore' } });
      toast.success(`Customer "${c.customerName}" dipulihkan dari arsip.`);
      load();
    } catch (e) {
      toast.error(e.message);
    }
  }

  async function openHistory(c) {
    try {
      const r = await api(`/api/customers/${c.id}/logs`);
      setHistoryData({ customer: c, logs: r.logs });
    } catch (e) {
      toast.error(e.message);
    }
  }

  const rows = data?.data || [];

  return (
    <div>
      <PageHeader
        title="Master Customer"
        description="Database customer beserta alamat utama & nomor telepon."
        actions={
          <>
            <Button onClick={() => setFormModal({ mode: 'create' })}>
              <Plus size={15} /> Tambah Customer
            </Button>
            {isAdmin && (
              <>
                <Button variant="secondary" onClick={() => setImportModal(true)}>
                  <Upload size={15} /> Import Excel
                </Button>
                <a href="/api/customers/template">
                  <Button variant="secondary"><Download size={15} /> Template</Button>
                </a>
                <a href="/api/customers/export">
                  <Button variant="secondary"><FileSpreadsheet size={15} /> Export Excel</Button>
                </a>
              </>
            )}
          </>
        }
      />

      <Card className="mb-4 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              className="pl-9"
              placeholder="Cari nama customer..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          {isAdmin && (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                className="accent-primary-500"
                checked={archived}
                onChange={(e) => { setArchived(e.target.checked); setPage(1); }}
              />
              <Archive size={14} /> Tampilkan arsip
            </label>
          )}
        </div>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="px-4 py-3 font-medium">No</th>
                <th className="px-4 py-3 font-medium">Nama Customer</th>
                <th className="px-4 py-3 font-medium">Alamat Customer</th>
                <th className="px-4 py-3 font-medium">No. Telepon</th>
                <th className="px-4 py-3 font-medium">Pengiriman</th>
                <th className="px-4 py-3 font-medium">Terakhir Diubah</th>
                <th className="px-4 py-3 text-center font-medium">Opsi</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={7} className="py-10 text-center text-sm text-gray-400">Memuat data...</td></tr>
              )}
              {!loading && rows.length === 0 && (
                <tr><td colSpan={7}><EmptyState title="Tidak ada customer" description="Tambahkan customer baru atau ubah kata kunci pencarian." /></td></tr>
              )}
              {!loading &&
                rows.map((c, i) => (
                  <tr key={c.id} className="border-b border-gray-50 align-top hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-400">{(data.page - 1) * data.pageSize + i + 1}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-800">{c.customerName}</p>
                      {c.isArchived && <Badge color="gray">Arsip</Badge>}
                    </td>
                    <td className="max-w-[280px] px-4 py-3 text-xs text-gray-500">
                      <span className="line-clamp-2">{c.address || <i className="text-gray-300">(alamat belum diisi)</i>}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-600">
                      {c.phoneNumber || <i className="text-gray-300">(belum diisi)</i>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge color="blue">{c._count.shipments}x</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">
                      {formatDateTime(c.updatedAt)}
                      {c.updatedBy && <span className="block">oleh {c.updatedBy}</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-center gap-1">
                        <Button variant="ghost" size="xs" title="Edit alamat (Admin: nama juga)" onClick={() => setFormModal({ mode: 'edit', customer: c })}>
                          <Pencil size={14} />
                        </Button>
                        {isAdmin && (
                          <>
                            <Button variant="ghost" size="xs" title="Riwayat perubahan" onClick={() => openHistory(c)}>
                              <History size={14} />
                            </Button>
                            {archived && (
                              <Button variant="ghost" size="xs" title="Pulihkan" onClick={() => handleRestore(c)}>
                                <RotateCcw size={14} />
                              </Button>
                            )}
                            <Button variant="ghost" size="xs" className="text-red-500 hover:bg-red-50" title={archived ? 'Hapus permanen' : 'Hapus (arsip)'} onClick={() => handleDelete(c)}>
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

      {/* Modal tambah/edit customer */}
      {formModal?.mode === 'create' && (
        <CustomerFormModal
          open
          mode="create"
          canEditName={isAdmin}
          onClose={() => setFormModal(null)}
          onSaved={() => load()}
        />
      )}
      {formModal?.mode === 'edit' && (
        <CustomerFormModal
          open
          mode="edit"
          customer={formModal.customer}
          canEditName={isAdmin}
          onClose={() => setFormModal(null)}
          onSaved={() => load()}
        />
      )}

      {/* Modal import Excel */}
      {importModal && <ImportModal open onClose={() => setImportModal(false)} onImported={() => load()} />}

      {/* Modal riwayat perubahan */}
      {historyData && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4">
          <div className="flex max-h-[80vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h3 className="font-semibold text-gray-800">Riwayat Perubahan Customer</h3>
                <p className="text-xs text-gray-400">{historyData.customer.customerName}</p>
              </div>
              <button onClick={() => setHistoryData(null)} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {historyData.logs.length === 0 ? (
                <EmptyState title="Belum ada riwayat perubahan" />
              ) : (
                <div className="space-y-3">
                  {historyData.logs.map((log) => (
                    <div key={log.id} className="rounded-lg border border-gray-100 p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <Badge color="orange">{ACTION_LABELS[log.action] || log.action}</Badge>
                        <span className="text-xs text-gray-400">{formatDateTime(log.createdAt)}</span>
                      </div>
                      <p className="mt-2 text-xs text-gray-500">oleh {log.changedBy || '-'}</p>
                      {(log.oldName || log.newName) && (
                        <p className="mt-1 text-xs">Nama: <b>{log.oldName || '-'}</b> → <b>{log.newName || '-'}</b></p>
                      )}
                      {(log.oldAddress || log.newAddress) && (
                        <p className="text-xs">Alamat: <b>{log.oldAddress || '-'}</b> → <b>{log.newAddress || '-'}</b></p>
                      )}
                      {(log.oldPhone || log.newPhone) && (
                        <p className="text-xs">No. Telepon: <b>{log.oldPhone || '-'}</b> → <b>{log.newPhone || '-'}</b></p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
